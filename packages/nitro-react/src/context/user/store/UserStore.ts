import { ClubLevelEnum, NoobnessLevelEnum, RoomChatBubbleWidthType, RoomChatModeType, RoomChatScrollSpeedType, SecurityLevelEnum } from '@nitrodevco/nitro-api';
import { DiscordPreferencesMessageType, IPerk } from '@nitrodevco/nitro-packets';
import { createStore } from 'zustand';

import { createUserAvatarSwitcherSlice, UserAvatarSwitcherSlice } from './UserAvatarSwitcherSlice';
import { createUserChatCommandsSlice, UserChatCommandsSlice } from './UserChatCommandsSlice';
import { createUserEffectsSlice, UserEffectsSlice } from './UserEffectsSlice';
import { createUserFriendsSlice, UserFriendsSlice } from './UserFriendsSlice';
import { createUserInfoSlice, UserInfoSlice } from './UserInfoSlice';
import { createUserPaidNameChangeSlice, UserPaidNameChangeSlice } from './UserPaidNameChangeSlice';
import { createUserPurseSlice, UserPurseSlice } from './UserPurseSlice';
import { createUserSocialSlice, UserSocialSlice } from './UserSocialSlice';
import { createUserSoundSettingsSlice, UserSoundSettingsSlice } from './UserSoundSettingsSlice';
import { createUserWordFilterSlice, UserWordFilterSlice } from './UserWordFilterSlice';

/** The user store: everything about the logged-in account. */
type State = {
    tags: string[];
    clubLevel: ClubLevelEnum;
    securityLevel: SecurityLevelEnum;
    isAmbassador: boolean;
    /**
     * Not in Flash: the permission nodes a Turbo server says the user holds (its `permission.nodes`
     * extension), or `null` when the server never sent them (any other server, or a Turbo that
     * declined). With them, every `ClientGate` asks its node; without, its `securityLevel`
     * threshold, as Flash does.
     */
    permissionNodes: ReadonlySet<string> | null;
    /** Not in Flash: the Turbo extensions the server accepted, by name, at the agreed version. */
    turboCapabilities: ReadonlyMap<string, number>;
    /** Every perk the server sent, by code. */
    perks: ReadonlyMap<string, IPerk>;
    noobnessLevel: number;
    isEmailVerified: boolean;
    systemOpen: boolean;
    systemShutdown: boolean;
    isAuthenticHabbo: boolean;
    /** The room camera stays put when the avatar walks. */
    isRoomCameraFollowDisabled: boolean;
    roomInvitesIgnored: boolean;
    /**
     * "Click through avatars": a plain click on a user goes to what is behind them. Kept in this
     * browser, not on the account.
     */
    avatarActionsCollapsed: boolean;
    /** Who is told when this user comes online. */
    onlineIndicatorPreference: number;
    /** 0 qwerty, 1 azerty, 2 qwertz: which letter a wired window's movement keys name. */
    keyboardLayout: number;
    /** Asked for once at start; `null` until it answers. */
    discordPreferences: DiscordPreferencesMessageType | null;
    /**
     * The account's remembered UI switches, one bit each, kept whole because `SetUIFlagsComposer`
     * sends the whole word back.
     */
    uiFlags: number;
    /**
     * The room tools folded to their strip. Set once as the room's tools are built, then only by
     * their own strip. Starts collapsed.
     */
    roomToolsCollapsed: boolean;
    /** The bubble style the user's own messages are sent with. */
    preferredChatStyle: number;
    /** Clamped to 0 (S) to 4 (XXL): how much larger the bubbles' text is drawn (`chatFontSizeScale`). */
    chatSizePreference: number;
    /** Account-level chat settings, which the newer client moved out of the room settings. */
    chatMode: RoomChatModeType;
    chatBubbleWidth: RoomChatBubbleWidthType;
    chatScrollSpeed: RoomChatScrollSpeedType;
    /** The NFT chat styles (ids 1000-9999) the account holds. */
    nftChatStyles: number[];
    /**
     * Seconds left of the Builders Club subscription. The floor plan editor counts it down for the
     * whole session and disables the save once it runs out, so it is kept for the account rather
     * than the room.
     */
    buildersClubSecondsLeft: number;
    /** The same subscription with its grace period, which the catalogue's Builders Club page shows. */
    buildersClubSecondsLeftWithGrace: number;
    /** How many furni the subscription currently allows, and the most it ever would. */
    buildersClubFurniLimit: number;
    buildersClubMaxFurniLimit: number;
    /** The bought chat styles: a list, then one at a time. */
    purchasableChatStyles: number[];
    /**
     * The colours of the mystery box and key the account is collecting, as the server names them
     * (`MYSTERY_BOX_KEY_COLORS`); empty for none.
     */
    mysteryBoxColor: string;
    mysteryKeyColor: string;
};

/** The bits of `uiFlags` this client knows about. */
export enum UiFlagEnum {
    /** Set while the friend bar is open; cleared while it is folded to its tools. */
    FriendBarExpanded = 1,
    /** Set while the room tools are expanded; cleared while they are collapsed. */
    RoomToolsExpanded = 2,
    /** No warning before a room's own windows, in any room. */
    WiredUiWarningIgnored = 4,
}

export interface UserChatPreferences {
    preferredChatStyle: number;
    chatSizePreference: number;
    chatMode: RoomChatModeType;
    chatBubbleWidth: RoomChatBubbleWidthType;
    chatScrollSpeed: RoomChatScrollSpeedType;
}

type Actions = {
    setTags: (tags: string[]) => void;
    setAvailabilityStatus: (systemOpen: boolean, systemShutdown: boolean, isAuthenticHabbo: boolean) => void;
    setRights: (clubLevel: ClubLevelEnum, securityLevel: SecurityLevelEnum, isAmbassador: boolean) => void;
    setPermissionNodes: (permissionNodes: ReadonlySet<string> | null) => void;
    setTurboCapabilities: (turboCapabilities: ReadonlyMap<string, number>) => void;
    /** Merges: a message carrying some perks updates those and keeps the rest. */
    mergePerks: (perks: IPerk[]) => void;
    setNoobnessLevel: (noobnessLevel: NoobnessLevelEnum) => void;
    increasePetRespects: () => void;
    decreasePetRespects: () => void;
    setChatPreferences: (preferences: UserChatPreferences) => void;
    setPreferredChatStyle: (preferredChatStyle: number) => void;
    /** The caller clamps it. */
    setChatSizePreference: (chatSizePreference: number) => void;
    setUiFlags: (uiFlags: number) => void;
    setRoomToolsCollapsed: (roomToolsCollapsed: boolean) => void;
    setRoomCameraFollowDisabled: (isRoomCameraFollowDisabled: boolean) => void;
    setRoomInvitesIgnored: (roomInvitesIgnored: boolean) => void;
    setAvatarActionsCollapsed: (avatarActionsCollapsed: boolean) => void;
    setOnlineIndicatorPreference: (onlineIndicatorPreference: number) => void;
    setKeyboardLayout: (keyboardLayout: number) => void;
    setDiscordPreferences: (discordPreferences: DiscordPreferencesMessageType) => void;
    /** Flips one bit and hands back the whole word, so the caller can send it on. */
    setUiFlag: (flag: UiFlagEnum, on: boolean) => number;
    setNftChatStyles: (nftChatStyles: number[]) => void;
    setPurchasableChatStyles: (purchasableChatStyles: number[]) => void;
    /** One style bought or taken away. */
    setPurchasableChatStyleOwned: (styleId: number, owned: boolean) => void;
    setBuildersClubSubscription: (secondsLeft: number, secondsLeftWithGrace: number, furniLimit: number, maxFurniLimit: number) => void;
    /**
     * The floor plan editor's ten-second countdown, so the save stops working the moment the
     * subscription does.
     */
    decreaseBuildersClubSecondsLeft: (seconds: number) => void;
    setMysteryBoxKeys: (mysteryBoxColor: string, mysteryKeyColor: string) => void;
};

/** The storage key Habbo's JavaScript client keeps the switch under. */
const AVATAR_ACTIONS_COLLAPSED_KEY = 'habbo.avatarContextMenu.collapsed';

const readAvatarActionsCollapsed = (): boolean => {
    try {
        return (typeof window !== 'undefined') && (window.localStorage.getItem(AVATAR_ACTIONS_COLLAPSED_KEY) === 'true');
    } catch {
        return false;
    }
};

const initialState: State = {
    tags: [],
    clubLevel: ClubLevelEnum.None,
    securityLevel: 0,
    isAmbassador: false,
    permissionNodes: null,
    turboCapabilities: new Map(),
    perks: new Map(),
    noobnessLevel: -1,
    isEmailVerified: false,
    systemOpen: false,
    systemShutdown: false,
    isAuthenticHabbo: false,
    isRoomCameraFollowDisabled: false,
    roomInvitesIgnored: false,
    avatarActionsCollapsed: readAvatarActionsCollapsed(),
    onlineIndicatorPreference: 0,
    keyboardLayout: 0,
    discordPreferences: null,
    uiFlags: 0,
    roomToolsCollapsed: true,
    preferredChatStyle: 0,
    chatSizePreference: 0,
    chatMode: RoomChatModeType.FreeFlow,
    chatBubbleWidth: RoomChatBubbleWidthType.Normal,
    chatScrollSpeed: RoomChatScrollSpeedType.Normal,
    nftChatStyles: [],
    purchasableChatStyles: [],
    buildersClubSecondsLeft: 0,
    buildersClubSecondsLeftWithGrace: 0,
    buildersClubFurniLimit: 0,
    buildersClubMaxFurniLimit: 0,
    mysteryBoxColor: '',
    mysteryKeyColor: '',
};

export type UserStore = State & Actions & UserInfoSlice & UserFriendsSlice & UserPurseSlice & UserEffectsSlice & UserSocialSlice & UserSoundSettingsSlice & UserWordFilterSlice & UserChatCommandsSlice & UserPaidNameChangeSlice & UserAvatarSwitcherSlice;

export const createUserStore = () => createStore<UserStore>()((set, get, store) => ({
    ...initialState,
    setRights: (clubLevel: ClubLevelEnum, securityLevel: SecurityLevelEnum, isAmbassador: boolean) => set({ clubLevel, securityLevel, isAmbassador }),
    setPermissionNodes: (permissionNodes: ReadonlySet<string> | null) => set({ permissionNodes }),
    setTurboCapabilities: (turboCapabilities: ReadonlyMap<string, number>) => set({ turboCapabilities }),
    mergePerks: (perks: IPerk[]) => set(state => ({ perks: new Map([ ...state.perks, ...perks.map(perk => [ perk.code, perk ] as const) ]) })),
    setNoobnessLevel: (noobnessLevel: NoobnessLevelEnum) => set({ noobnessLevel }),
    increasePetRespects: () => set(state => ({ petRespectLeft: state.petRespectLeft + 1 })),
    decreasePetRespects: () => set(state => ({ petRespectLeft: state.petRespectLeft - 1 })),
    setTags: (tags: string[]) => set({ tags }),
    setAvailabilityStatus: (systemOpen: boolean, systemShutdown: boolean, isAuthenticHabbo: boolean) => set({ systemOpen, systemShutdown, isAuthenticHabbo }),
    setChatPreferences: (preferences: UserChatPreferences) => set({ ...preferences }),
    setPreferredChatStyle: (preferredChatStyle: number) => set({ preferredChatStyle }),
    setChatSizePreference: (chatSizePreference: number) => set({ chatSizePreference }),
    setUiFlags: (uiFlags: number) => set({ uiFlags }),
    setRoomToolsCollapsed: (roomToolsCollapsed: boolean) => set({ roomToolsCollapsed }),
    setRoomCameraFollowDisabled: (isRoomCameraFollowDisabled: boolean) => set({ isRoomCameraFollowDisabled }),
    setRoomInvitesIgnored: (roomInvitesIgnored: boolean) => set({ roomInvitesIgnored }),
    setAvatarActionsCollapsed: (avatarActionsCollapsed: boolean) => {
        try {
            window.localStorage.setItem(AVATAR_ACTIONS_COLLAPSED_KEY, String(avatarActionsCollapsed));
        } catch {
            // Without storage the switch lasts for the session, as in Habbo's JavaScript client.
        }

        set({ avatarActionsCollapsed });
    },
    setOnlineIndicatorPreference: (onlineIndicatorPreference: number) => set({ onlineIndicatorPreference }),
    setKeyboardLayout: (keyboardLayout: number) => set({ keyboardLayout }),
    setDiscordPreferences: (discordPreferences: DiscordPreferencesMessageType) => set({ discordPreferences }),
    setUiFlag: (flag: UiFlagEnum, on: boolean) => {
        const uiFlags = on ? (get().uiFlags | flag) : (get().uiFlags & ~flag);

        set({ uiFlags });

        return uiFlags;
    },
    setNftChatStyles: (nftChatStyles: number[]) => set({ nftChatStyles }),
    setPurchasableChatStyles: (purchasableChatStyles: number[]) => set({ purchasableChatStyles }),
    setPurchasableChatStyleOwned: (styleId: number, owned: boolean) => set(state => ({
        purchasableChatStyles: owned
            ? [ ...state.purchasableChatStyles, styleId ]
            : state.purchasableChatStyles.filter((id, index) => (index !== state.purchasableChatStyles.indexOf(styleId))),
    })),
    setBuildersClubSubscription: (buildersClubSecondsLeft: number, buildersClubSecondsLeftWithGrace: number, buildersClubFurniLimit: number, buildersClubMaxFurniLimit: number) => set({ buildersClubSecondsLeft, buildersClubSecondsLeftWithGrace, buildersClubFurniLimit, buildersClubMaxFurniLimit }),
    decreaseBuildersClubSecondsLeft: (seconds: number) => set(state => ({ buildersClubSecondsLeft: state.buildersClubSecondsLeft - seconds })),
    setMysteryBoxKeys: (mysteryBoxColor: string, mysteryKeyColor: string) => set({ mysteryBoxColor, mysteryKeyColor }),
    ...createUserInfoSlice(set, get, store),
    ...createUserFriendsSlice(set, get, store),
    ...createUserPurseSlice(set, get, store),
    ...createUserEffectsSlice(set, get, store),
    ...createUserSocialSlice(set, get, store),
    ...createUserSoundSettingsSlice(set, get, store),
    ...createUserWordFilterSlice(set, get, store),
    ...createUserChatCommandsSlice(set, get, store),
    ...createUserPaidNameChangeSlice(set, get, store),
    ...createUserAvatarSwitcherSlice(set, get, store),
}));

/**
 * The one UserStore, alive as long as the app, so it needs no provider. Components read it through
 * their hooks; code outside React uses `getState()`, which is always current.
 */
export const userStore = createUserStore();
