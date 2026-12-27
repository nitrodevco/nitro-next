/**
 * The quest list's packets (`quest/IncomingMessages`), and the event that docks the toolbar's VIP
 * quests promo.
 */
import { CitizenshipVipOfferPromoEnabledMessage, CloseConnectionMessage, QuestCancelledMessage, QuestCompletedMessage, QuestMessage, QuestsMessage, RoomCompetitionInitComposer, RoomEntryInfoMessage, ScrSendUserInfoMessage } from '@nitrodevco/nitro-packets';

import { onCitizenshipVipQuestsPromoEnabled, onQuestCancelledMessage, onQuestCompletedMessage, onQuestMessage, onQuestRoomExit, onQuests, resetQuests } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { configBoolean, configInteger, systemStore } from '#base/context/system';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerQuestHandlers = ({ subscribe, send }: WebSocketConnection) => {
    resetQuests();

    return subscribeAll(subscribe, [
        on(QuestsMessage, data => onQuests(data.quests)),
        on(QuestMessage, data => onQuestMessage(data.quest)),
        on(QuestCancelledMessage, data => onQuestCancelledMessage(data.quest, data.expired)),
        on(QuestCompletedMessage, data => onQuestCompletedMessage(send, data.quest, data.showDialog)),
        on(CitizenshipVipOfferPromoEnabledMessage, () => onCitizenshipVipQuestsPromoEnabled()),
        on(RoomEntryInfoMessage, () => {
            const showsUi = (configInteger('new.identity', 0) <= 0) || !configBoolean('new.identity.hide.ui');

            if (showsUi) send(new RoomCompetitionInitComposer({}));
        }),
        on(ScrSendUserInfoMessage, (data) => {
            if (data.isVIP && (data.responseType === 2)) send(new RoomCompetitionInitComposer({}));
        }),
        on(CloseConnectionMessage, () => {
            systemStore.getState().hideWindow('quests');
            onQuestRoomExit();
        }),
    ]);
};
