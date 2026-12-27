// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Which rows a page asks for. The members window maps its type dropmenu's options to them, leaving
 * out those the viewer has not.
 */
export const GUILD_MEMBER_SEARCH_MEMBERS = 0;
export const GUILD_MEMBER_SEARCH_ADMINS = 1;
export const GUILD_MEMBER_SEARCH_PENDING = 2;
export const GUILD_MEMBER_SEARCH_BLOCKED = 3;
/** The users invited who have not answered. */
export const GUILD_MEMBER_SEARCH_INVITED = 4;

export type GetGuildMembersComposerType = {
    groupId: number;
    pageIndex: number;
    /** The user name filter the window's search box holds. */
    searchText: string;
    /** One of the `GUILD_MEMBER_SEARCH_*` values. */
    searchType: number;
};

export class GetGuildMembersComposer implements IOutgoingPacket<GetGuildMembersComposerType> {
    public constructor(private params: GetGuildMembersComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.pageIndex,
            this.params.searchText,
            this.params.searchType,
        ];
    }
}
