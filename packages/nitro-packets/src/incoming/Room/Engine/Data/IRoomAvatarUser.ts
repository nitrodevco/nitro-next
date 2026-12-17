// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { IAvatarCollectibles } from '@nitrodevco/nitro-api';

export interface IRoomAvatarUser {
    gender: string;
    groupId: number;
    groupStatus: number;
    groupName: string;
    swimFigure: string;
    activityPoints: number;
    isModerator: boolean;
    /**
     * Build 116's `UserMessageData.collectibles`: what the user wears that is a collectible. The
     * server sends it only to a client that announced `avatar_collectibles`; `null` otherwise.
     */
    collectibles: IAvatarCollectibles | null;
    badgesRank: number;
    /** Build 140: the user in the room's own group - 0 none, 1 owner, 2 admin, 3 member. */
    roomGroupStatus: number;
}
