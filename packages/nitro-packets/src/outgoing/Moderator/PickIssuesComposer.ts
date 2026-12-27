// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type PickIssuesComposerType = {
    issueIds: number[];
    retryEnabled: boolean;
    retryCount: number;
    message: string;
};

export class PickIssuesComposer implements IOutgoingPacket<PickIssuesComposerType> {
    public constructor(private params: PickIssuesComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [ this.params.issueIds.length, ...this.params.issueIds, this.params.retryEnabled, this.params.retryCount, this.params.message ];
    }
}
