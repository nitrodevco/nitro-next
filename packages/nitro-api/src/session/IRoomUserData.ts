import { AvatarGenderType } from '../avatar';
import { RoomObjectUserType } from '../room';
import { IAvatarCollectibles } from './IAvatarCollectibles';
import { IRoomObjectData } from './IRoomObjectData';

/** `IRoomUserData.roomGroupStatus`. */
export const ROOM_GROUP_STATUS_NONE = 0;
export const ROOM_GROUP_STATUS_OWNER = 1;
export const ROOM_GROUP_STATUS_ADMIN = 2;
export const ROOM_GROUP_STATUS_MEMBER = 3;

export interface IRoomUserData extends IRoomObjectData {
    objectId: number;
    name: string;
    userType: RoomObjectUserType;
    gender: AvatarGenderType;
    figure: string;
    custom: string;
    webID: number;
    activityPoints: number;
    groupId: number;
    groupName: string;
    groupStatus: number;
    ownerId: number;
    ownerName: string;
    rarityLevel: number;
    hasSaddle: boolean;
    isRiding: boolean;
    canBreed: boolean;
    canHarvest: boolean;
    canRevive: boolean;
    hasBreedingPermission: boolean;
    petLevel: number;
    petPosture: string;
    botSkills: number[];
    isModerator: boolean;
    /** The user's place on the badge leaderboard, when they have one. */
    badgesRank?: number;
    /**
     * Build 116's `UserData.collectibles`: what a user wears that is a collectible, when the server
     * has said (`avatar_collectibles`, or a user change).
     */
    collectibles?: IAvatarCollectibles | null;
    /** Build 140: what the user is in the room's group, when the server has said (`ROOM_GROUP_STATUS_*`). */
    roomGroupStatus?: number;
}
