// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

// An issue's (account -1) or an account's (issue -1) default sanction for a topic, answered with
// `CfhSanction`.
export type ModToolSanctionComposerType = {
    issueId: number;
    accountId: number;
    topicId: number;
};

export class ModToolSanctionComposer implements IOutgoingPacket<ModToolSanctionComposerType> {
    public constructor(private params: ModToolSanctionComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [ this.params.issueId, this.params.accountId, this.params.topicId ];
    }
}
