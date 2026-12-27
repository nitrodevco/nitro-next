// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { ExtendedForumDataParser, IExtendedForumData } from './Data/ForumDataParser';

export type ForumDataMessageType = {
    forumData: IExtendedForumData;
};

export class ForumDataMessage implements IIncomingPacket<ForumDataMessageType> {
    public parse(wrapper: IMessageDataWrapper): ForumDataMessageType {
        return { forumData: ExtendedForumDataParser(wrapper) };
    }
}
