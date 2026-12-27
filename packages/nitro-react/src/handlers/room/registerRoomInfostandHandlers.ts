import { GetHabboGroupBadgesComposer, HabboUserBadgesMessage, RelationshipStatusInfoEventMessage, RoomReadyMessage, TeleportRelinkResultMessage } from '@nitrodevco/nitro-packets';

import { onTeleportRelinkResult } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { roomStore } from '#base/context/room';

import { on, subscribeAll } from '../packetSubscriptions';

/**
 * What the infostand shows about a person that the room does not carry: badges and relationship
 * counts, asked for when they are selected. The group badges of the room's occupants are asked for
 * as the room opens. A teleport relink's answer is heard by the relink dialog itself.
 */
export const registerRoomInfostandHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const { setBadges, setRelationships } = roomStore.getState();

    return subscribeAll(subscribe, [
        on(RoomReadyMessage, () => send(new GetHabboGroupBadgesComposer({}))),

        on(HabboUserBadgesMessage, data => setBadges(data.userId, data.selectedBadges)),

        on(RelationshipStatusInfoEventMessage, data => setRelationships(data.userId, data.relationships)),

        on(TeleportRelinkResultMessage, data => onTeleportRelinkResult(data.success)),
    ]);
};
