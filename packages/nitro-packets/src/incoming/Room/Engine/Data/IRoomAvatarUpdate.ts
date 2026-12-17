import { IRoomAvatarAction } from './IRoomAvatarAction';

export interface IRoomAvatarUpdate {
    objectId: number;
    sourceX: number;
    sourceY: number;
    sourceZ: number;
    headRotation: number;
    bodyRotation: number;
    jumpingPower: number;
    targetX: number;
    targetY: number;
    targetZ: number;
    height: number;
    didMove: boolean;
    canStandUp: boolean;
    skipPositionUpdate: boolean;
    /** Build 140: `IRoomAvatarUser.roomGroupStatus` as it is now; `null` when the server does not say. */
    roomGroupStatus: number | null;
    actions: IRoomAvatarAction[];
}
