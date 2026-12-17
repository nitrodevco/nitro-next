// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { GroupOverviewEntryParser, IGroupOverviewEntry } from '../Data/GroupOverviewParser';

/**
 * Build 140's `UnknownMessageEvent_9ec12c` (parser `UnknownClass_633a4b`): one page of a category
 * of the groups window. The header is the port's own (7760).
 */
export type GroupsOverviewMessageType = {
    /** The `GetGroupsOverviewComposer.requestId` this answers; a page nobody waits for is dropped. */
    requestId: number;
    /** 0, else the reason (`groups.result.<n>`). */
    resultCode: number;
    category: number;
    pageIndex: number;
    pageSize: number;
    normalizedQuery: string;
    totalEntries: number;
    entries: IGroupOverviewEntry[];
};

export class GroupsOverviewMessage implements IIncomingPacket<GroupsOverviewMessageType> {
    public parse(wrapper: IMessageDataWrapper): GroupsOverviewMessageType {
        const packet: GroupsOverviewMessageType = {
            requestId: wrapper.readInt(),
            resultCode: wrapper.readInt(),
            category: wrapper.readInt(),
            pageIndex: wrapper.readInt(),
            pageSize: wrapper.readInt(),
            normalizedQuery: wrapper.readString(),
            totalEntries: wrapper.readInt(),
            entries: [],
        };

        let count = wrapper.readInt();

        while (count > 0) {
            packet.entries.push(GroupOverviewEntryParser(wrapper, packet.category));

            count--;
        }

        return packet;
    }
}
