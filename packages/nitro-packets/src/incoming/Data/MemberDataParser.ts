import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Flash `MemberData._type`: what the user is to the group. Since build 140 `member` is the owner,
 * an admin or a plain member; before, it was every type but a pending request.
 */
export const GUILD_MEMBER_TYPE_OWNER = 0;
export const GUILD_MEMBER_TYPE_ADMIN = 1;
export const GUILD_MEMBER_TYPE_MEMBER = 2;
export const GUILD_MEMBER_TYPE_REQUESTED = 3;
export const GUILD_MEMBER_TYPE_BLOCKED = 4;
/** Build 140: the group invited the user, who has not answered. */
export const GUILD_MEMBER_TYPE_INVITED = 5;

/** Flash `MemberData`. */
export interface IMemberData {
    /** One of the `GUILD_MEMBER_TYPE_*` values. */
    type: number;
    userId: number;
    userName: string;
    figure: string;
    memberSince: string;
    /** Build 140: what `CancelGroupInvitationComposer` takes an invitation back by; 0 unless invited. */
    invitationId: number;
}

export const MemberDataParser = (wrapper: IMessageDataWrapper): IMemberData => {
    const data: IMemberData = {
        type: GUILD_MEMBER_TYPE_MEMBER,
        userId: 0,
        userName: '',
        figure: '',
        memberSince: '',
        invitationId: 0,
    };

    data.type = wrapper.readInt();
    data.userId = wrapper.readInt();
    data.userName = wrapper.readString();
    data.figure = wrapper.readString();
    data.memberSince = wrapper.readString();

    if (data.type === GUILD_MEMBER_TYPE_INVITED) data.invitationId = wrapper.readInt();

    return data;
};

/** `MemberData.owner`. */
export const isGuildMemberOwner = (member: IMemberData): boolean => Number(member.type) === GUILD_MEMBER_TYPE_OWNER;

/** `MemberData.admin`. */
export const isGuildMemberAdmin = (member: IMemberData): boolean => Number(member.type) === GUILD_MEMBER_TYPE_ADMIN;

/** `MemberData.member` - the owner, an admin or a plain member. */
export const isGuildMemberMember = (member: IMemberData): boolean => isGuildMemberOwner(member) || isGuildMemberAdmin(member) || (Number(member.type) === GUILD_MEMBER_TYPE_MEMBER);

/** `MemberData.invited`. */
export const isGuildMemberInvited = (member: IMemberData): boolean => Number(member.type) === GUILD_MEMBER_TYPE_INVITED;

/** `MemberData.blocked`. */
export const isGuildMemberBlocked = (member: IMemberData): boolean => Number(member.type) === GUILD_MEMBER_TYPE_BLOCKED;
