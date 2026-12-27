// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IQuestMessageData, QuestMessageDataParser } from './QuestsMessage';

export type QuestMessageType = {
    quest: IQuestMessageData;
};

export class QuestMessage implements IIncomingPacket<QuestMessageType> {
    public parse(wrapper: IMessageDataWrapper): QuestMessageType {
        return { quest: QuestMessageDataParser(wrapper) };
    }
}
