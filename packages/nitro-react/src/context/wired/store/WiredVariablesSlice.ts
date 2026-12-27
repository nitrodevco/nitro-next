/**
 * The room's wired variables as the client last synchronized them, and the request state. When to
 * ask for the hash, when for the diffs and who is told is in
 * `commands/wired/wiredSynchronizerCommands.ts`.
 *
 * `variablesById` is `undefined` until the first diff arrives, which tells "never synchronized" from
 * "synchronized, no variables", as in Flash.
 */
import type { IWiredVariable } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

export const WIRED_VARIABLES_STATUS_IDLE = 0;
export const WIRED_VARIABLES_STATUS_AWAIT_HASH = 1;
export const WIRED_VARIABLES_STATUS_AWAIT_DIFFS = 2;

/** A `getAllVariables` callback: called once with the sorted variables, then forgotten. */
export type WiredVariablesListener = (variables: IWiredVariable[]) => void;

type State = {
    variablesStatus: number;
    /** `performance.now()` of the last request or answer; -1 before the first. */
    variablesRequestedAt: number;
    allVariablesHash: number;
    variablesById: Record<string, IWiredVariable> | undefined;
    /** What `WiredGetAllVariablesDiffsComposer` sends back. */
    variableHashesById: Record<string, number> | undefined;
    /** Kept ready so a view can select it without sorting on every render. */
    sortedVariables: IWiredVariable[];
    variablesListeners: WiredVariablesListener[];
};

type Actions = {
    setVariablesStatus: (variablesStatus: number) => void;
    setVariablesRequestedAt: (variablesRequestedAt: number) => void;
    setAllVariablesHash: (allVariablesHash: number) => void;
    /** Replaces the cache; `sortedVariables` is what the caller sorted it into. */
    setVariablesCache: (variablesById: Record<string, IWiredVariable>, variableHashesById: Record<string, number>, sortedVariables: IWiredVariable[]) => void;
    setVariablesListeners: (variablesListeners: WiredVariablesListener[]) => void;
};

export const WiredVariablesSliceInitialState: State = {
    variablesStatus: WIRED_VARIABLES_STATUS_IDLE,
    variablesRequestedAt: -1,
    allVariablesHash: 0,
    variablesById: undefined,
    variableHashesById: undefined,
    sortedVariables: [],
    variablesListeners: [],
};

export type WiredVariablesSlice = State & Actions;

export const createWiredVariablesSlice: StateCreator<WiredVariablesSlice, [], [], WiredVariablesSlice> = set => ({
    ...WiredVariablesSliceInitialState,
    setVariablesStatus: variablesStatus => set({ variablesStatus }),
    setVariablesRequestedAt: variablesRequestedAt => set({ variablesRequestedAt }),
    setAllVariablesHash: allVariablesHash => set({ allVariablesHash }),
    setVariablesCache: (variablesById, variableHashesById, sortedVariables) => set({ variablesById, variableHashesById, sortedVariables }),
    setVariablesListeners: variablesListeners => set({ variablesListeners }),
});
