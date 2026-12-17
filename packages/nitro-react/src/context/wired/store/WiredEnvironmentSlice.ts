/**
 * What the room's wired tells every client in it - `WiredEnvironment`: whether a "user clicks
 * user" trigger is listening (so a click on an avatar is reported to the server before a menu
 * opens), the achievements the room can progress, and the click settings a `wf_act_click_conf`
 * box has switched on.
 *
 * `clickSettingsIgnored` is Flash's `§_-31R§`: someone who may edit the room's wired can switch
 * the click settings off for themselves through the toggle on the click settings notification.
 */
import type { IWiredContextMenuOption } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

/** `WiredEnvironment.CLICK_USER_DEFAULT`. */
export const WIRED_CLICK_USER_DEFAULT = 0;
/** `WiredEnvironment.CLICK_USER_CLICK_WALK_BEHIND` - "game mode": avatars are clicked without menus or selection. */
export const WIRED_CLICK_USER_CLICK_WALK_BEHIND = 1;
/** `WiredEnvironment.CLICK_USER_PASS_THROUGH` - clicks go through avatars. */
export const WIRED_CLICK_USER_PASS_THROUGH = 2;
/** `WiredEnvironment.CLICK_FURNI_DEFAULT`. */
export const WIRED_CLICK_FURNI_DEFAULT = 0;
/** `WiredEnvironment.CLICK_FURNI_PASS_THROUGH` - clicks go through furni. */
export const WIRED_CLICK_FURNI_PASS_THROUGH = 1;

/** `WiredUserClickHandledEvent` - the server's answer to a reported click on a user; each answer is an object of its own. */
export interface WiredUserClickHandled {
    /** The clicked user's room index. */
    index: number;
    /** Whether the user's menu should open after all. */
    openMenu: boolean;
    /** The options the room's wired put in the user's menu (build 140), empty for none. */
    menu: readonly IWiredContextMenuOption[];
}

/** The options the room's wired put in a clicked furni's menu (build 140). */
export interface WiredFurniContextMenu {
    /** The furni's id, a wall item's negated. */
    furniId: number;
    menu: readonly IWiredContextMenuOption[];
}

type State = {
    hasClickUserWired: boolean;
    /**
     * `WiredEnvironment.achievements` - `achievementsInRoom`: the `ProgressAchievement` box's
     * dropdown (`WiredElementContext.achievementsInRoom`), the achievements window's `wired_games`
     * category (`AchievementController.achievementIsVisible` lists only the `WF_<name>`
     * achievements named here) and the room tools' `button_achievements`, shown while this list is
     * not empty (`WIRED_ACHIEVEMENTS_UPDATED`) and opening `questengine/achievements/wired_games`.
     */
    wiredAchievements: string[];
    /**
     * The inputs of wired's windows some trigger of the room waits for (`confirmation.primary`,
     * `cutscene.<id>.<choice>`), build 140: the client settles any other input by itself.
     */
    wiredUiInputs: string[];
    /** `§_-Gx§` as the server sent it; `clickUserOption` is what applies. */
    clickUserSetting: number;
    clickFurniSetting: number;
    clickSettingsIgnored: boolean;
    userClickHandled: WiredUserClickHandled | undefined;
    /** The wired menu over the furni last clicked, until it is closed or anything else is selected. */
    furniContextMenu: WiredFurniContextMenu | undefined;
};

type Actions = {
    setWiredEnvironment: (hasClickUserWired: boolean, wiredAchievements: string[], wiredUiInputs: string[]) => void;
    setHasClickUserWired: (hasClickUserWired: boolean) => void;
    setClickSettings: (clickUserSetting: number, clickFurniSetting: number) => void;
    setClickSettingsIgnored: (clickSettingsIgnored: boolean) => void;
    setUserClickHandled: (index: number, openMenu: boolean, menu: readonly IWiredContextMenuOption[]) => void;
    setFurniContextMenu: (furniContextMenu: WiredFurniContextMenu | undefined) => void;
};

/**
 * What `REE_DISPOSED` clears. Flash's `WiredEnvironment.clear` drops `hasClickUserWired` and the
 * inputs wired's windows wait for; the click settings are put back by `leaveRoom`, and the
 * achievements are replaced by the next room's `WiredEnvironment` packet. The last click answer
 * and the menu over a furni belong to the room they were given in.
 */
export const WiredEnvironmentSliceRoomState: Pick<State, 'hasClickUserWired' | 'wiredUiInputs' | 'userClickHandled' | 'furniContextMenu'> = {
    hasClickUserWired: false,
    wiredUiInputs: [],
    userClickHandled: undefined,
    furniContextMenu: undefined,
};

export const WiredEnvironmentSliceInitialState: State = {
    ...WiredEnvironmentSliceRoomState,
    wiredAchievements: [],
    clickUserSetting: WIRED_CLICK_USER_DEFAULT,
    clickFurniSetting: WIRED_CLICK_FURNI_DEFAULT,
    clickSettingsIgnored: false,
};

export type WiredEnvironmentSlice = State & Actions;

export const createWiredEnvironmentSlice: StateCreator<WiredEnvironmentSlice, [], [], WiredEnvironmentSlice> = set => ({
    ...WiredEnvironmentSliceInitialState,
    setWiredEnvironment: (hasClickUserWired, wiredAchievements, wiredUiInputs) => set({ hasClickUserWired, wiredAchievements, wiredUiInputs }),
    setHasClickUserWired: hasClickUserWired => set({ hasClickUserWired }),
    setClickSettings: (clickUserSetting, clickFurniSetting) => set({ clickUserSetting, clickFurniSetting }),
    setClickSettingsIgnored: clickSettingsIgnored => set({ clickSettingsIgnored }),
    setUserClickHandled: (index, openMenu, menu) => set({ userClickHandled: { index, openMenu, menu } }),
    setFurniContextMenu: furniContextMenu => set({ furniContextMenu }),
});
