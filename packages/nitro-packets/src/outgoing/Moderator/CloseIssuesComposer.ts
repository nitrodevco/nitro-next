import { IOutgoingPacket } from '@nitrodevco/nitro-api';

// The reason goes first.
export type CloseIssuesComposerType = {
    issueIds: number[];
    closeReason: number;
};

export class CloseIssuesComposer implements IOutgoingPacket<CloseIssuesComposerType> {
    public constructor(private params: CloseIssuesComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [ this.params.closeReason, this.params.issueIds.length, ...this.params.issueIds ];
    }
}
