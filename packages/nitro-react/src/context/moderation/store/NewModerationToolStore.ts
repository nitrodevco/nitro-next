/**
 * An easter egg dressed as a moderation tool (`NewModerationTool`), which any user can come across
 * and which moderates nothing. A hotel alert, or a notification whisper in one room, holding
 * "MODERATOR privileges" hands the user a fake `ADM` badge and opens it. Its five tabs pretend to
 * ban, alert, warn and give, and each sets a bit of the tool's completion. Using all five asks the
 * server for the badge spelled by the first letters of the message's words
 * (`RequestABadgeComposer`); closing it untouched asks for the one spelled by the second letters.
 *
 * What the tabs hold and the tab on show last for the session, as in Flash. The store keeps the
 * codes' rules; `commands/moderation/newModerationToolCommands` does the sending, the dialogs and
 * the sounds.
 */
import { createStore } from 'zustand';

/** Otherwise the index of the tab, which is each main view button's `id`. */
export const NEW_MOD_TOOL_MAIN_VIEW = -1;
export const NEW_MOD_TOOL_BAN = 0;
export const NEW_MOD_TOOL_HOTEL_ALERT = 1;
export const NEW_MOD_TOOL_SEND_WARNING = 2;
export const NEW_MOD_TOOL_GIVE_COINS = 3;
export const NEW_MOD_TOOL_GIVE_FURNI = 4;

type State = {
    /** The window is on the desktop. */
    showing: boolean;
    /** The tab on show, or the main view. */
    activeTab: number;
    /** A bit per tab that has done its thing. */
    completion: number;
    /** The first and second letters of the message's words; '' once asked for. */
    secretCode1: string;
    secretCode2: string;
    /** The ban tab's inputs. */
    banUserName: string;
    banSelected: boolean;
    /** -1 while the drop menu shows the layout's own caption. */
    banDuration: number;
    hotelAlertText: string;
    /** The warning tab's inputs and its flags for "too short" and "too long" having been shown. */
    warningUserName: string;
    warningText: string;
    warningShort: boolean;
    warningLong: boolean;
    /** `donatingCoins` while its sounds play (`add_coins_btn` disabled). */
    coinsUserName: string;
    coinsAmount: string;
    donatingCoins: boolean;
    furniUserName: string;
    furniProductName: string;
    furniAmount: string;
};

type Actions = {
    /** What a view types or picks, and what the commands set. */
    updateNewModerationTool: (update: Partial<State>) => void;
    /** True when both codes were found in the message. */
    findCodes: (text: string) => boolean;
    /** Sets a tab's bit; returns the first code once all five are set, and only once. */
    completeTab: (bit: number) => string | undefined;
    /** Hides the tool; returns the second code when no tab did anything, and only once. */
    closeTool: () => string | undefined;
};

export type NewModerationToolStore = State & Actions;

/** Every tab's bit. */
const ALL_TABS = 0x1F;

/** The character at `index` of each space-split word long enough to have one. */
export const charsAtWordIndexes = (text: string, index: number): string => text.split(' ').filter(word => word.length > index).map(word => word.charAt(index)).join('');

export const createNewModerationToolStore = () => createStore<NewModerationToolStore>()((set, get) => ({
    showing: false,
    activeTab: NEW_MOD_TOOL_MAIN_VIEW,
    completion: 0,
    secretCode1: '',
    secretCode2: '',
    banUserName: '',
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

export const newModerationToolStore = createNewModerationToolStore();
