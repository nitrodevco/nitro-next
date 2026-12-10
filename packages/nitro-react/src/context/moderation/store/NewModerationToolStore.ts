/**
 * Flash's `moderation/NewModerationTool`: not a moderation tool but an easter egg dressed as one,
 * which any user can come across and which moderates nothing. A hotel alert, or a notification
 * whisper in one room, holding "MODERATOR privileges" hands the user a fake `ADM` badge and opens
 * the tool; its five tabs pretend to ban, alert, warn and give, and each sets a bit of the tool's
 * completion. Using all five asks the server for the badge spelled by the first letters of the
 * message's words (`RequestABadgeComposer`); closing it untouched asks for the one spelled by the
 * second letters.
 *
 * Flash builds the window once and only adds it to or takes it from the desktop, so everything
 * the tabs hold - their texts, the radio, the amounts - and the tab on show last for the session;
 * so they do here. The store keeps the codes' rules; `commands/moderation/newModerationToolCommands`
 * does the sending, the dialogs and the sounds.
 */
import { createStore } from 'zustand';

/** `setActiveSubView`'s index - each main view button's `id`, in `§_-E1b§`'s order. */
export const NEW_MOD_TOOL_MAIN_VIEW = -1;
export const NEW_MOD_TOOL_BAN = 0;
export const NEW_MOD_TOOL_HOTEL_ALERT = 1;
export const NEW_MOD_TOOL_SEND_WARNING = 2;
export const NEW_MOD_TOOL_GIVE_COINS = 3;
export const NEW_MOD_TOOL_GIVE_FURNI = 4;

type State = {
    /** `isShowing`: the window is on the desktop. */
    showing: boolean;
    /** `_active`: the tab on show, or the main view. */
    activeTab: number;
    /** `§_-P12§`: a bit per tab that has done its thing. */
    completion: number;
    /** `_secretCode1` / `_secretCode2`: the first and second letters of the message's words; '' once asked for. */
    secretCode1: string;
    secretCode2: string;
    /** `UserBanManagementTool`: `ban_username_input`, the `ban_type` radio and `duration_selector`. */
    banUserName: string;
    banSelected: boolean;
    /** The drop menu's selection; -1 while it shows the layout's own caption. */
    banDuration: number;
    /** `HotelAlertTool`'s `hotel_alert_input`. */
    hotelAlertText: string;
    /** `SendWarning`'s two inputs and its two flags (`§_-51y§`: "too short" was shown, `§_-A1E§`: "too long"). */
    warningUserName: string;
    warningText: string;
    warningShort: boolean;
    warningLong: boolean;
    /** `GiveCredits`' inputs; `donatingCoins` while its sounds play (`add_coins_btn` disabled). */
    coinsUserName: string;
    coinsAmount: string;
    donatingCoins: boolean;
    /** `GiveFurniture`'s inputs. */
    furniUserName: string;
    furniProductName: string;
    furniAmount: string;
};

type Actions = {
    /** What a view types or picks, and what the commands set. */
    updateNewModerationTool: (update: Partial<State>) => void;
    /** `findCodes`: the message's codes; true when both were found (`receiveModeratorPrivileges` goes on). */
    findCodes: (text: string) => boolean;
    /** `setToolCompletion`: a tab's bit set; answers the first code once all five are set, and only once. */
    completeTab: (bit: number) => string | undefined;
    /** `onWindowClose`: the tool hidden; answers the second code when no tab did anything, and only once. */
    closeTool: () => string | undefined;
};

export type NewModerationToolStore = State & Actions;

/** Every tab's bit (`0x1F`). */
const ALL_TABS = 0x1F;

/** `charsAtWordIndexes`: the character at `index` of each space-split word long enough to have one. */
export const charsAtWordIndexes = (text: string, index: number): string => text.split(' ').filter(word => word.length > index).map(word => word.charAt(index)).join('');

export const createNewModerationToolStore = () => createStore<NewModerationToolStore>()((set, get) => ({
    showing: false,
    activeTab: NEW_MOD_TOOL_MAIN_VIEW,
    completion: 0,
    secretCode1: '',
    secretCode2: '',
    banUserName: '',
    // The constructor's `getBanRadio.select()`.
    banSelected: true,
    banDuration: -1,
    hotelAlertText: '',
    warningUserName: '',
    warningText: '',
    warningShort: false,
    warningLong: false,
    // The layout's captions.
    coinsUserName: 'name',
    coinsAmount: '1',
    donatingCoins: false,
    furniUserName: 'name',
    furniProductName: 'throne',
    furniAmount: '1',
    updateNewModerationTool: update => set(update),
    findCodes: (text) => {
        const secretCode1 = charsAtWordIndexes(text, 0);
        const secretCode2 = charsAtWordIndexes(text, 1);

        set({ secretCode1, secretCode2 });

        return (secretCode1 !== '') && (secretCode2 !== '');
    },
    completeTab: (bit) => {
        const completion = get().completion | (1 << bit);
        const { secretCode1 } = get();

        if ((secretCode1 === '') || ((completion & ALL_TABS) !== ALL_TABS)) {
            set({ completion });

            return undefined;
        }

        set({ completion, secretCode1: '' });

        return secretCode1;
    },
    closeTool: () => {
        const { secretCode2, completion } = get();

        if ((secretCode2 === '') || (completion !== 0)) {
            set({ showing: false });

            return undefined;
        }

        set({ showing: false, secretCode2: '' });

        return secretCode2;
    },
}));

/** The one tool, for the whole session. */
export const newModerationToolStore = createNewModerationToolStore();
