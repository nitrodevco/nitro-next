// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type CallForHelpFromForumThreadComposerType = {
    groupId: number;
    threadId: number;
    topicId: number;
    message: string;
    name: string;
    email: string;
};

export class CallForHelpFromForumThreadComposer implements IOutgoingPacket<CallForHelpFromForumThreadComposerType> {
    public constructor(private params: CallForHelpFromForumThreadComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.threadId,
            this.params.topicId,
            this.params.message,
            this.params.name,
            this.params.email,
        ];
    }
}
