import { AvatarGenderType } from '../avatar';

export interface IUserInfo {
    userId: number;
    name: string;
    figure: string;
    sex: AvatarGenderType;
    customData: string;
    realName: string;
    directMail: boolean;
    respectTotal: number;
    respectLeft: number;
    petRespectLeft: number;
    streamPublishingAllowed: boolean;
    lastAccessDate: string;
    nameChangeAllowed: boolean;
    accountSafetyLocked: boolean;
    accountTradeLocked?: boolean;
    nameColor?: string;
    /** How many times today the respects may still be bought back. */
    respectReplenishesLeft?: number;
    maxRespectPerDay?: number;
    /** Which of the account's avatars this is; only from a server that lets the user switch between them. */
    avatarId?: string;
}
