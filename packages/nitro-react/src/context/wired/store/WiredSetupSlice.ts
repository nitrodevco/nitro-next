/**
 * The wired box being edited, while its dialog is open: the triggerable, the element that serves its
 * code, the picked furni and the update mode of the save in flight.
 *
 * What Flash keeps in its widgets is data here: the triggerable in the session is the *edited copy*
 * (delay, quantifier, filter/invert and the source types are changed on it by copy), and the
 * element's inputs are the `form` its definition made.
 *
 * What Flash never clears survives `resetRoom` on purpose: the once-per-session non-owner
 * confirmation and the dialog's last position.
 */
import type { IHabboGroupEntryData } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

import type { WiredElementEntry, WiredElementMemory, WiredTriggerable } from '#base/wired';

import { mergeWiredElementMemory, WiredElementMemorySlice } from './WiredElementMemorySlice';
import type { WiredVariablesListener } from './WiredVariablesSlice';

/** Save and close. */
export const WIRED_UPDATE_MODE_NORMAL = 0;
/** The quick menu's "save": the dialog stays open. */
export const WIRED_UPDATE_MODE_SAVE_WITHOUT_CLOSING = 1;
/** The quick menu's "paste into": the form is saved onto another box of the same type. */
export const WIRED_UPDATE_MODE_SAVE_INTO_OTHER = 2;

/** Which pick list room clicks go to in dual picking mode. */
export const WIRED_FURNI_PICKS_1 = 1;
export const WIRED_FURNI_PICKS_2 = 2;

export interface WiredSetupSession {
    /**
     * Counts every edit started, so a view can tell a fresh edit (paste, reset, another box) from a
     * re-render.
     */
    editId: number;
    /** The edited copy of what the server sent. */
    triggerable: WiredTriggerable;
    /** The element serving `triggerable.code`. */
    entry: WiredElementEntry;
    /** The element's inputs, made by `createForm` and only ever handed back to the same element. */
    form: unknown;
    /** In the order they were picked. Wall items are negative ids. */
    stuffIds1: number[];
    stuffIds2: number[];
    /** `WIRED_FURNI_PICKS_1` or `WIRED_FURNI_PICKS_2`. */
    activeFurniPicks: number;
    advancedExpanded: boolean;
    /** The quick menu's "paste into" checkbox. */
    copyIntoMode: boolean;
    /** Per merged section id: the source last chosen under each source type. */
    mergedSelectionCache: Record<number, Record<number, number>>;
}

type State = {
    setup: WiredSetupSession | undefined;
    /** The update mode of the save the server has not answered yet. */
    updateMode: number;
    /** `_variablesCallback` - a box waiting for the room's variables before its dialog opens. */
    pendingVariablesListener: WiredVariablesListener | undefined;
    /** A non-owner confirmed once that they want to change someone else's wired. */
    nonOwnerConfirmed: boolean;
    /** Where the dialog was last left; `undefined` centers it. */
    setupPosition: { x: number; y: number } | undefined;
    /** How many edits have been started, the source of `WiredSetupSession.editId`. */
    setupEditCount: number;
    /**
     * The user's groups, from the last `GuildMemberships`. An element asks for them with
     * `GetGuildMembershipsComposer` when its edit starts, and its view reads this list.
     */
    guildMemberships: IHabboGroupEntryData[];
};

type Actions = {
    /** Starts an edit; `editId` is assigned here. */
    openSetup: (session: Omit<WiredSetupSession, 'editId'>) => void;
    closeSetup: () => void;
    /** Merges a patch into the open session; ignored when nothing is open. */
    patchSetup: (patch: Partial<Omit<WiredSetupSession, 'editId'>>) => void;
    /** Merges a patch into the edited triggerable. */
    patchSetupTriggerable: (patch: Partial<WiredTriggerable>) => void;
    /** Merges a patch into the element's form, or replaces it through an updater. */
    setSetupForm: (update: object | ((form: unknown) => unknown)) => void;
    setUpdateMode: (updateMode: number) => void;
    setPendingVariablesListener: (pendingVariablesListener: WiredVariablesListener | undefined) => void;
    setNonOwnerConfirmed: (nonOwnerConfirmed: boolean) => void;
    setSetupPosition: (position: { x: number; y: number } | undefined) => void;
    setGuildMemberships: (guildMemberships: IHabboGroupEntryData[]) => void;
};

/** What `resetRoom` puts back: the confirmation, the position and the edit counter are kept. */
export const WiredSetupSliceRoomState: Pick<State, 'setup' | 'updateMode' | 'pendingVariablesListener'> = {
    setup: undefined,
    updateMode: WIRED_UPDATE_MODE_NORMAL,
    pendingVariablesListener: undefined,
};

export const WiredSetupSliceInitialState: State = {
    ...WiredSetupSliceRoomState,
    nonOwnerConfirmed: false,
    setupPosition: undefined,
    setupEditCount: 0,
    guildMemberships: [],
};

export type WiredSetupSlice = State & Actions;

/** The element's `rememberOnEdit` for a form it now holds (`WiredElementMemorySlice`). */
const rememberEdit = (elementMemory: Record<string, WiredElementMemory>, entry: WiredElementEntry, form: unknown): Record<string, WiredElementMemory> =>
    mergeWiredElementMemory(elementMemory, entry.definition, entry.definition.rememberOnEdit?.(form));

/** The edited triggerable with what the element writes into it for the form it now holds (`adjustTriggerable`). */
const adjustTriggerable = (entry: WiredElementEntry, form: unknown, triggerable: WiredTriggerable): WiredTriggerable => {
    const patch = entry.definition.adjustTriggerable?.(form, triggerable);

    return patch ? { ...triggerable, ...patch } : triggerable;
};

export const createWiredSetupSlice: StateCreator<WiredSetupSlice & WiredElementMemorySlice, [], [], WiredSetupSlice> = set => ({
    ...WiredSetupSliceInitialState,
    openSetup: session => set(x => ({
        setup: { ...session, triggerable: adjustTriggerable(session.entry, session.form, session.triggerable), editId: x.setupEditCount + 1 },
        setupEditCount: x.setupEditCount + 1,
        elementMemory: rememberEdit(x.elementMemory, session.entry, session.form),
    })),
    closeSetup: () => set({ setup: undefined }),
    patchSetup: patch => set((x) => {
        if (!x.setup) return x;

        const setup = { ...x.setup, ...patch };

        if ('form' in patch) setup.triggerable = adjustTriggerable(setup.entry, setup.form, setup.triggerable);

        return { setup, elementMemory: ('form' in patch) ? rememberEdit(x.elementMemory, setup.entry, setup.form) : x.elementMemory };
    }),
    patchSetupTriggerable: patch => set(x => (x.setup ? { setup: { ...x.setup, triggerable: { ...x.setup.triggerable, ...patch } } } : x)),
    setSetupForm: update => set((x) => {
        if (!x.setup) return x;

        const form = (typeof update === 'function') ? update(x.setup.form) : { ...(x.setup.form as object), ...update };

        return { setup: { ...x.setup, form, triggerable: adjustTriggerable(x.setup.entry, form, x.setup.triggerable) }, elementMemory: rememberEdit(x.elementMemory, x.setup.entry, form) };
    }),
    setUpdateMode: updateMode => set({ updateMode }),
    setPendingVariablesListener: pendingVariablesListener => set({ pendingVariablesListener }),
    setNonOwnerConfirmed: nonOwnerConfirmed => set({ nonOwnerConfirmed }),
    setSetupPosition: setupPosition => set({ setupPosition }),
    setGuildMemberships: guildMemberships => set({ guildMemberships }),
});
