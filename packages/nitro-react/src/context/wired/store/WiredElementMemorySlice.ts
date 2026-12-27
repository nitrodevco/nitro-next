/**
 * What each wired element remembers between edits, the fields a Flash element does not reset when
 * editing starts: the hand item lists, a bot's figure string, the last time zone read, the
 * neighbourhood's big mode preference and when the group elements last asked for the user's groups.
 *
 * Flash has one element instance per box type for the whole client session, so this state outlives
 * rooms and is not part of `resetRoom`. It goes when the elements' inputs are rebuilt (`clearCache`,
 * on a style change).
 *
 * Definitions write it through `rememberOnEdit` (after `createForm` and every form change) and
 * `rememberOnRead` (whenever the form is read for a save or a copy), and read it back through
 * `WiredElementContext.elementMemory`.
 */
import { StateCreator } from 'zustand';

import type { WiredElementDefinition, WiredElementMemory, WiredHolderKey } from '#base/wired';

/** An element instance's key. One element serves both a code and its `negativeCode`. */
export const wiredElementMemoryKey = (holder: WiredHolderKey, code: number) => `${holder}-${code}`;

const EMPTY_MEMORY: WiredElementMemory = {};

/** `{}` for an element instance that has remembered nothing yet. */
export const getWiredElementMemory = (elementMemory: Readonly<Record<string, WiredElementMemory>>, holder: WiredHolderKey, code: number): WiredElementMemory =>
    elementMemory[wiredElementMemoryKey(holder, code)] ?? EMPTY_MEMORY;

/** The same object when there is nothing to merge. */
export const mergeWiredElementMemory = (elementMemory: Readonly<Record<string, WiredElementMemory>>, definition: Pick<WiredElementDefinition<unknown>, 'holder' | 'code'>, patch: WiredElementMemory | null | undefined): Record<string, WiredElementMemory> => {
    if (!patch) return elementMemory;

    const key = wiredElementMemoryKey(definition.holder, definition.code);

    return { ...elementMemory, [key]: { ...(elementMemory[key] ?? EMPTY_MEMORY), ...patch } };
};

type State = {
    /** By `wiredElementMemoryKey`. */
    elementMemory: Record<string, WiredElementMemory>;
};

type Actions = {
    rememberWiredElement: (definition: Pick<WiredElementDefinition<unknown>, 'holder' | 'code'>, patch: WiredElementMemory | null | undefined) => void;
    /** For when every element's inputs are rebuilt. */
    clearWiredElementMemory: () => void;
};

export const WiredElementMemorySliceInitialState: State = {
    elementMemory: {},
};

export type WiredElementMemorySlice = State & Actions;

export const createWiredElementMemorySlice: StateCreator<WiredElementMemorySlice, [], [], WiredElementMemorySlice> = set => ({
    ...WiredElementMemorySliceInitialState,
    rememberWiredElement: (definition, patch) => set(x => (patch ? { elementMemory: mergeWiredElementMemory(x.elementMemory, definition, patch) } : x)),
    clearWiredElementMemory: () => set({ elementMemory: {} }),
});
