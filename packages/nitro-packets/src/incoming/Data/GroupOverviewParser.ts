// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** The categories of the groups window, in `GetGroupsOverviewComposer.category` (`UnknownClass_87e8c5`). */
export const GROUPS_OVERVIEW_ALL = 0;
export const GROUPS_OVERVIEW_OWNED = 1;
export const GROUPS_OVERVIEW_ADMIN = 2;
export const GROUPS_OVERVIEW_INVITATIONS = 3;
export const GROUPS_OVERVIEW_TRENDING = 4;
export const GROUPS_OVERVIEW_NEW = 5;

/** `IGroupOverview.role`: what the user is to the group (`groups.role.<n>`). */
export const GROUP_OVERVIEW_ROLE_NONE = 0;
export const GROUP_OVERVIEW_ROLE_MEMBER = 1;
export const GROUP_OVERVIEW_ROLE_ADMIN = 2;
export const GROUP_OVERVIEW_ROLE_OWNER = 3;

/** Build 140's `UnknownClass_a739de`: a group as the groups window and the invitations name it. */
export interface IGroupOverview {
    groupId: number;
    name: string;
    description: string;
    badgeCode: string;
    memberCount: number;
    /** One of `GROUP_OVERVIEW_ROLE_*`. */
    role: number;
    /** 0 for a group without a home room. */
    homeRoomId: number;
}

/** Build 140's `UnknownClass_87e8c5`: a row of the groups window. Only its own category fills the rest. */
export interface IGroupOverviewEntry extends IGroupOverview {
    /** Invitations only; 0 otherwise. */
    invitationId: number;
    /** Who sent the invitation; 0 is a wired. */
    inviterId: number;
    /** Empty when the inviter is no longer known. */
    inviterName: string;
    /** Trending groups only: their score, which the window does not show. */
    score: number;
    /** New groups only. */
    creationDate: string;
}

export const GroupOverviewParser = (wrapper: IMessageDataWrapper): IGroupOverview => ({
    groupId: wrapper.readInt(),
    name: wrapper.readString(),
    description: wrapper.readString(),
    badgeCode: wrapper.readString(),
    memberCount: wrapper.readInt(),
    role: wrapper.readInt(),
    homeRoomId: wrapper.readInt(),
});

export const GroupOverviewEntryParser = (wrapper: IMessageDataWrapper, category: number): IGroupOverviewEntry => {
    const entry: IGroupOverviewEntry = {
        ...GroupOverviewParser(wrapper),
        invitationId: 0,
        inviterId: 0,
        inviterName: '',
        score: 0,
        creationDate: '',
    };

    switch (category) {
        case GROUPS_OVERVIEW_INVITATIONS:
            entry.invitationId = wrapper.readInt();
            entry.inviterId = wrapper.readInt();
            entry.inviterName = wrapper.readString();
            break;
        case GROUPS_OVERVIEW_TRENDING:
            entry.score = wrapper.readInt();
            break;
        case GROUPS_OVERVIEW_NEW:
            entry.creationDate = wrapper.readString();
            break;
    }

    return entry;
};
