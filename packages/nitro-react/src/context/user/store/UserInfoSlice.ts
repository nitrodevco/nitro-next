import { AvatarGenderType, IUserInfo } from '@nitrodevco/nitro-api';
import { StateCreator } from 'zustand';

/** The logged-in user: the user object at login and everything else kept about them. */
type State = IUserInfo & {
    /**
     * The own avatar menu opens on its name change page. Undefined until the session sets it, which
     * leaves it to `use_minimized_own_avatar_menu`.
     */
    useMinimizedOwnAvatarMenu: boolean | undefined;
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
    useMinimizedOwnAvatarMenu: undefined,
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
