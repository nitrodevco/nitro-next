// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IQuestMessageData, QuestMessageDataParser } from './QuestsMessage';

export type QuestCancelledMessageType = {
    expired: boolean;
    quest: IQuestMessageData;
};

/** `expired`, then the quest. */
export class QuestCancelledMessage implements IIncomingPacket<QuestCancelledMessageType> {
    public parse(wrapper: IMessageDataWrapper): QuestCancelledMessageType {
        const expired = wrapper.readBoolean();

        return { expired, quest: QuestMessageDataParser(wrapper) };
    }
}
