// Body filled by hand: the packet sync must not replace it.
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
     * What the user wears that is a collectible. The server sends it only to a client that announced
     * `avatar_collectibles`; `null` otherwise.
     */
    collectibles: IAvatarCollectibles | null;
    badgesRank: number;
    /** The user in the room's own group: 0 none, 1 owner, 2 admin, 3 member. */
    roomGroupStatus: number;
}
