/**
 * The teleport relink of Habbo's build 116: the furni infostand's `relink` button opening the
 * dialog (`InfoStandWidget.unk_c24306` and `UnknownClass_0f9d2a.open`), the dialog sending its
 * choice (`submit`) and hearing the answer (`onResult`, `showResult`).
 */
import { RoomObjectCategoryEnum } from '@nitrodevco/nitro-api';
import { RelinkTeleportComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { getRoom, roomStore } from '#base/context/room';
import { systemStore, translate as t } from '#base/context/system';
import { userStore } from '#base/context/user';
import { relinkableTeleportName, teleportRelinkTargets } from '#base/utils';

/** `UnknownClass_0f9d2a.unk_056db1` for a floor furni of the room on screen: its name when the user may relink it. */
const relinkableName = (objectId: number) => relinkableTeleportName(getRoom()?.getRoomObject(objectId, RoomObjectCategoryEnum.Floor), userStore.getState().userId, systemStore.getState().floorItems);

/** `UnknownClass_0f9d2a.showResult`: the alert the relink ends on. */
const showTeleportRelinkResult = (success: boolean) => systemStore.getState().showAlert(
    t('teleport.relink', 'Relink teleport'),
    success ? t('teleport.relink.success', 'Teleports linked.') : t('teleport.relink.failure', 'The teleports could not be linked.'),
);

/**
 * `InfoStandWidget.unk_c24306`: opens the dialog on a teleport of the room, unless one is open or
 * the furni is not the user's to relink - with the user's other teleports of the room as they are
 * now (`UnknownClass_0f9d2a.open`).
 */
export const openTeleportRelink = (objectId: number) => {
    const room = getRoom();
    const { teleportRelink, openTeleportRelink: open } = roomStore.getState();

    if (!room || teleportRelink || (relinkableName(objectId) === null)) return;

    open(objectId, teleportRelinkTargets(room.getRoomObjectsForCategory(RoomObjectCategoryEnum.Floor), objectId, userStore.getState().userId, systemStore.getState().floorItems));
};

/**
 * The dialog's `submit`: the teleport chosen in the menu is sent, after both are checked again -
 * one that was picked up or is no longer the user's to relink closes the dialog on the failure
 * alert without asking the server. The dialog then waits for the answer.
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

/** The dialog's `onResult`, while it waits: it closes on the alert saying how it went. */
export const onTeleportRelinkResult = (success: boolean) => {
    const { teleportRelink, closeTeleportRelink } = roomStore.getState();

    if (!teleportRelink?.pending) return;

    closeTeleportRelink();
    showTeleportRelinkResult(success);
};
