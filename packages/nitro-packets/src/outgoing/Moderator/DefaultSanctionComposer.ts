// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type DefaultSanctionComposerType = {
    userId: number;
    topicId: number;
    message: string;
    /** -1 when not acting on an issue: then it is not sent. */
    issueId: number;
};

export class DefaultSanctionComposer implements IOutgoingPacket<DefaultSanctionComposerType> {
    public constructor(private params: DefaultSanctionComposerType) { }

    public compose(): (number | string | boolean)[] {
        const values: (number | string)[] = [ this.params.userId, this.params.topicId, this.params.message ];

        if (this.params.issueId !== -1) values.push(this.params.issueId);

        return values;
    }
}
