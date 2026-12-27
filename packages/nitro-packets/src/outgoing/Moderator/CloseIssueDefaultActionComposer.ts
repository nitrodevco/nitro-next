// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type CloseIssueDefaultActionComposerType = {
    issueId: number;
    otherIssueIds: number[];
    topicId: number;
};

export class CloseIssueDefaultActionComposer implements IOutgoingPacket<CloseIssueDefaultActionComposerType> {
    public constructor(private params: CloseIssueDefaultActionComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [ this.params.issueId, this.params.otherIssueIds.length, ...this.params.otherIssueIds, this.params.topicId ];
    }
}
