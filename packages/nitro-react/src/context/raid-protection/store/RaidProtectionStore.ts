/**
 * The state of the raid protection settings and their one window
 * (`RaidProtectionSettingsController`), which lasts the session.
 *
 * - `capabilities`: the rooms the server said the user may manage. Only the live current room is
 *   ever kept.
 * - `settings`: each room's settings as the server last sent them.
 * - `requestedRoomId`: the room whose settings a link asked for; the answer for it opens the window.
 * - `savingRoomId`: the room a save is out for, 0 when none is; a second save waits.
 * - `confirmation`: turning protection on asks first.
 * - `view`: what the window shows while it is up, the settings it was updated with and its controls;
 *   `saveOutstanding` disables its save button.
 */
import type { IRaidProtectionSettings } from '@nitrodevco/nitro-packets';
import { createStore } from 'zustand';

/** What is read off the window's controls. */
export type RaidProtectionDraft = Pick<IRaidProtectionSettings, 'enabled' | 'detectionSensitivity' | 'actionType' | 'banDurationSeconds' | 'guardEnabled' | 'guardDurationSeconds' | 'guardSensitivity'>;

export interface RaidProtectionView {
    /** The settings the window was last updated with. */
    settings: IRaidProtectionSettings;
    /** The controls, as set on update and changed by the user since. */
    draft: RaidProtectionDraft;
}

export interface RaidProtectionConfirmation {
    /** The settings to save once confirmed. */
    draft: IRaidProtectionSettings;
    /** The stored settings the confirmation was asked against. */
    previous: IRaidProtectionSettings;
    /** The confirm dialog's id. */
    dialogId: number;
}

type State = {
    capabilities: number[];
    settings: Record<number, IRaidProtectionSettings>;
    requestedRoomId: number;
    savingRoomId: number;
    confirmation: RaidProtectionConfirmation | undefined;
    view: RaidProtectionView | undefined;
    saveOutstanding: boolean;
};

type Actions = {
    setCapability: (roomId: number, canManage: boolean) => void;
    setSettings: (settings: IRaidProtectionSettings) => void;
    forgetRoom: (roomId: number) => void;
    setRequestedRoomId: (roomId: number) => void;
    setSavingRoomId: (roomId: number) => void;
    setConfirmation: (confirmation: RaidProtectionConfirmation | undefined) => void;
    /** Puts the controls back to `settings`. */
    showView: (settings: IRaidProtectionSettings) => void;
    /** Updates a window that is already up. */
    updateView: (settings: IRaidProtectionSettings) => void;
    /** A control changed. */
    setDraft: (changes: Partial<RaidProtectionDraft>) => void;
    hideView: () => void;
    setSaveOutstanding: (saveOutstanding: boolean) => void;
    resetRaidProtection: () => void;
};

export type RaidProtectionStore = State & Actions;

const INITIAL: State = {
    capabilities: [],
    settings: {},
    requestedRoomId: 0,
    savingRoomId: 0,
    confirmation: undefined,
    view: undefined,
    saveOutstanding: false,
};

const draftOf = ({ enabled, detectionSensitivity, actionType, banDurationSeconds, guardEnabled, guardDurationSeconds, guardSensitivity }: IRaidProtectionSettings): RaidProtectionDraft =>
    ({ enabled, detectionSensitivity, actionType, banDurationSeconds, guardEnabled, guardDurationSeconds, guardSensitivity });

export const createRaidProtectionStore = () => createStore<RaidProtectionStore>()(set => ({
    ...INITIAL,
    setCapability: (roomId, canManage) => set(x => ({ capabilities: canManage ? [ ...x.capabilities.filter(id => id !== roomId), roomId ] : x.capabilities.filter(id => id !== roomId) })),
    setSettings: settings => set(x => ({ settings: { ...x.settings, [settings.roomId]: settings } })),
    forgetRoom: roomId => set((x) => {
        const settings = { ...x.settings };

        delete settings[roomId];

        return { capabilities: x.capabilities.filter(id => id !== roomId), settings };
    }),
    setRequestedRoomId: requestedRoomId => set({ requestedRoomId }),
    setSavingRoomId: savingRoomId => set({ savingRoomId }),
    setConfirmation: confirmation => set({ confirmation }),
    showView: settings => set({ view: { settings, draft: draftOf(settings) } }),
    updateView: settings => set(x => (x.view ? { view: { settings, draft: draftOf(settings) } } : x)),
    setDraft: changes => set(x => (x.view ? { view: { ...x.view, draft: { ...x.view.draft, ...changes } } } : x)),
    hideView: () => set({ view: undefined }),
    setSaveOutstanding: saveOutstanding => set({ saveOutstanding }),
    resetRaidProtection: () => set({ ...INITIAL }),
}));

export const raidProtectionStore = createRaidProtectionStore();
