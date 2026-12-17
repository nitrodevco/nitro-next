// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownClass_326224`: asks for one page of a category of the groups window, answered by `GroupsOverviewMessage` with the same request id.
 * The header is the port's own (7760).
 */
export type GetGroupsOverviewComposerType = {
    requestId: number;
    /** One of `GROUPS_OVERVIEW_*`. */
    category: number;
    pageIndex: number;
    pageSize: number;
    query: string;
};

export class GetGroupsOverviewComposer implements IOutgoingPacket<GetGroupsOverviewComposerType> {
    public constructor(private params: GetGroupsOverviewComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.requestId,
            this.params.category,
            this.params.pageIndex,
            this.params.pageSize,
            this.params.query,
        ];
    }
}
