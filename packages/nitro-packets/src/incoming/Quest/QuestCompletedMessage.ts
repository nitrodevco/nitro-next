// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IQuestMessageData, QuestMessageDataParser } from './QuestsMessage';

export type QuestCompletedMessageType = {
    quest: IQuestMessageData;
    showDialog: boolean;
};

/** The quest, then `showDialog`. */
export class QuestCompletedMessage implements IIncomingPacket<QuestCompletedMessageType> {
    public parse(wrapper: IMessageDataWrapper): QuestCompletedMessageType {
        const quest = QuestMessageDataParser(wrapper);

        return { quest, showDialog: wrapper.readBoolean() };
    }
}
