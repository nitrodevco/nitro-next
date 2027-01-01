/**
 * The avatar switcher: the account's other avatars, and making one more. Only
 * `avatarSwitcherCommands` and the handlers write the state; the window is the registry's
 * `avatar_switcher`.
 */
import type { IAccountAvatar } from '@nitrodevco/nitro-packets';
import type { StateCreator } from 'zustand';

/** The window's frame, which `open` brings to the front when it is up already. */
export const AVATAR_SWITCHER_FRAME_ID = 'avatar_switcher';

/** What the switcher waits for, one at a time. */
export type AvatarSwitcherOperation = 'list' | 'looks' | 'checkName' | 'create' | 'switch';

/** An avatar's look; the gender is `M` or `F`. */
export interface AvatarOutfit {
    figure: string;
    gender: string;
}

/** Where a new avatar is made: in the window, or over the whole client. */
export type AvatarCreationMode = 'window' | 'fullScreen';

export interface AvatarSwitcherState {
    /** `null` while the avatars are listed. */
    creation: AvatarCreationMode | null;
    avatars: readonly IAccountAvatar[];
    /** How many more avatars the account may make now. */
    creatableSlots: number;
    /** Slots shown empty, which the account cannot fill yet. */
    emptySlots: number;
    operation: AvatarSwitcherOperation | null;
    status: string;
    statusIsError: boolean;
    /** The new avatar's name, and why it cannot be used. */
    name: string;
    nameError: string;
    /** Off once the name has been taken to make the avatar with. */
    nameEditable: boolean;
    /** The looks to pick from, and the one picked. */
    looks: readonly AvatarOutfit[];
    look: AvatarOutfit | null;
    publicProfile: boolean;
}

type State = {
    /** The server lets this account switch avatars. */
    avatarSwitcherAvailable: boolean;
    avatarSwitcher: AvatarSwitcherState;
};

type Actions = {
    setAvatarSwitcherAvailable: (avatarSwitcherAvailable: boolean) => void;
    updateAvatarSwitcher: (update: Partial<AvatarSwitcherState>) => void;
    resetAvatarSwitcher: () => void;
};

const CLOSED: AvatarSwitcherState = {
    creation: null,
    avatars: [],
    creatableSlots: 0,
    emptySlots: 0,
    operation: null,
    status: '',
    statusIsError: false,
    name: '',
    nameError: '',
    nameEditable: true,
    looks: [],
    look: null,
    publicProfile: false,
};

export type UserAvatarSwitcherSlice = State & Actions;

export const createUserAvatarSwitcherSlice: StateCreator<UserAvatarSwitcherSlice, [], [], UserAvatarSwitcherSlice> = set => ({
    avatarSwitcherAvailable: false,
    avatarSwitcher: CLOSED,
    setAvatarSwitcherAvailable: avatarSwitcherAvailable => set({ avatarSwitcherAvailable }),
    updateAvatarSwitcher: update => set(state => ({ avatarSwitcher: { ...state.avatarSwitcher, ...update } })),
    resetAvatarSwitcher: () => set({ avatarSwitcher: CLOSED }),
});
