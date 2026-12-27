/**
 * Relinking a teleport: the furni infostand's `relink` button opens the dialog, which sends its
 * choice and hears the answer.
 */
import { RoomObjectCategoryEnum } from '@nitrodevco/nitro-api';
import { RelinkTeleportComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { getRoom, roomStore } from '#base/context/room';
import { systemStore, translate as t } from '#base/context/system';
import { userStore } from '#base/context/user';
import { relinkableTeleportName, teleportRelinkTargets } from '#base/utils';

/** The teleport's name when the user may relink it. */
const relinkableName = (objectId: number) => relinkableTeleportName(getRoom()?.getRoomObject(objectId, RoomObjectCategoryEnum.Floor), userStore.getState().userId, systemStore.getState().floorItems);

/** The alert the relink ends on. */
const showTeleportRelinkResult = (success: boolean) => systemStore.getState().showAlert(
    t('teleport.relink', 'Relink teleport'),
    success ? t('teleport.relink.success', 'Teleports linked.') : t('teleport.relink.failure', 'The teleports could not be linked.'),
);

/**
 * Opens the dialog on a teleport of the room, with the user's other teleports of the room as they
 * are now. Not when one is open or the furni is not the user's to relink.
 */
export const openTeleportRelink = (objectId: number) => {
    const room = getRoom();
    const { teleportRelink, openTeleportRelink: open } = roomStore.getState();

    if (!room || teleportRelink || (relinkableName(objectId) === null)) return;

    open(objectId, teleportRelinkTargets(room.getRoomObjectsForCategory(RoomObjectCategoryEnum.Floor), objectId, userStore.getState().userId, systemStore.getState().floorItems));
};

/**
 * Sends the chosen teleport after checking both again: one that was picked up or is no longer the
 * user's to relink closes the dialog on the failure alert without asking the server. The dialog then
 * waits for the answer.
 */
export const submitTeleportRelink = (send: Send) => {
    const { teleportRelink, closeTeleportRelink, setTeleportRelinkPending } = roomStore.getState();

    if (!teleportRelink || teleportRelink.pending) return;

    const target = teleportRelink.targets[teleportRelink.selection - 1];

    if (!target) return;

    if ((relinkableName(teleportRelink.sourceId) === null) || (relinkableName(target.id) === null)) {
        closeTeleportRelink();
        showTeleportRelinkResult(false);

        return;
    }

    send(new RelinkTeleportComposer({ sourceItemId: teleportRelink.sourceId, targetItemId: target.id }));
    setTeleportRelinkPending();
};

/** While the dialog waits: it closes on the alert saying how it went. */
export const onTeleportRelinkResult = (success: boolean) => {
    const { teleportRelink, closeTeleportRelink } = roomStore.getState();

    if (!teleportRelink?.pending) return;

    closeTeleportRelink();
    showTeleportRelinkResult(success);
};
