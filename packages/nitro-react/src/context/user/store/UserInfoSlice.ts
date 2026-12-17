import { AvatarGenderType, IUserInfo } from '@nitrodevco/nitro-api';
import { StateCreator } from 'zustand';

/**
 * Who you are - the user object at login and everything Flash's `SessionDataManager` kept about
 * the logged-in user.
 */
type State = IUserInfo & {
    /** `AvatarInfoWidget.useMinimizedOwnAvatarMenu`: the own menu opens on its name change page (`use_minimized_own_avatar_menu`). */
    useMinimizedOwnAvatarMenu: boolean;
};

type Actions = {
    setUserInfo: (userInfo: IUserInfo) => void;
    setName: (name: string, nameChangeAllowed: boolean) => void;
    setFigure: (figure: string, sex: AvatarGenderType) => void;
    setAccountSafetyLocked: (accountSafetyLocked: boolean) => void;
    setEmailVerified: (directMail: boolean) => void;
    setUseMinimizedOwnAvatarMenu: (useMinimizedOwnAvatarMenu: boolean) => void;
};

export const UserInfoSliceInitialState: State = {
    userId: -1,
    name: '',
    figure: '',
    sex: AvatarGenderType.Male,
    customData: '',
    realName: '',
    directMail: false,
    respectTotal: 0,
    respectLeft: 0,
    petRespectLeft: 0,
    streamPublishingAllowed: false,
    lastAccessDate: '',
    nameChangeAllowed: false,
    accountSafetyLocked: false,
    accountTradeLocked: false,
    nameColor: '',
    respectReplenishesLeft: 0,
    maxRespectPerDay: 0,
    useMinimizedOwnAvatarMenu: false,
};

export type UserInfoSlice = State & Actions;

export const createUserInfoSlice: StateCreator<UserInfoSlice, [], [], UserInfoSlice> = set => ({
    ...UserInfoSliceInitialState,
    setUserInfo: (userInfo: IUserInfo) => set({ ...userInfo }),
    setName: (name: string, nameChangeAllowed: boolean) => set({ name, nameChangeAllowed }),
    setFigure: (figure: string, sex: AvatarGenderType) => set({ figure, sex }),
    setAccountSafetyLocked: (accountSafetyLocked: boolean) => set({ accountSafetyLocked }),
    setEmailVerified: (directMail: boolean) => set({ directMail }),
    setUseMinimizedOwnAvatarMenu: (useMinimizedOwnAvatarMenu: boolean) => set({ useMinimizedOwnAvatarMenu }),
});
