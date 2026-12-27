/**
 * The wired menu's variable overview tab: the room's variables by target, the selected one's
 * properties and texts, and the "highlight holders" mode with what it has lit up in the room.
 * Per-room state like the rest of the menu (see `WiredMenuSlice`).
 */
import type { IWiredVariable } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

/** A user the highlighter has lit up: its value text, and whether it is a pet (drawn and bubbled the way furni are). */
export interface WiredHighlightedUser {
    value: string | null;
    isPet: boolean;
}

type State = {
    /** The target whose variables are listed; furni (0) at first. */
    overviewType: number;
    /** `null` while loading. */
    overviewVariables: IWiredVariable[] | null;
    /** By variable id. */
    overviewSelectedId: string | null;
    overviewHighlightEnabled: boolean;
    /** A jump to a variable by name that came before the variables did. */
    overviewPendingJump: string | null;
    /** The variable a jump found, selected by the next list update. */
    overviewFocusId: string | null;
    /** Bumped whenever the variable list's scrolling is to be reset. */
    overviewListScrollKey: number;
    /** The same for the texts table. */
    overviewTextsScrollKey: number;
    /** Lit furni (negative: wall items) and the value shown over each, `null` for none. */
    overviewHeldFurni: Record<number, string | null>;
    /** Lit users by room index. */
    overviewHeldUsers: Record<number, WiredHighlightedUser>;
    /** `performance.now()` of the last variables and holders requests, for the 500 ms polls. */
    overviewRequestedAt: number;
    overviewHoldersRequestedAt: number;
};

type Actions = {
    patchWiredOverview: (patch: Partial<State>) => void;
};

export const WiredMenuOverviewSliceInitialState: State = {
    overviewType: 0,
    overviewVariables: null,
    overviewSelectedId: null,
    overviewHighlightEnabled: false,
    overviewPendingJump: null,
    overviewFocusId: null,
    overviewListScrollKey: 0,
    overviewTextsScrollKey: 0,
    overviewHeldFurni: {},
    overviewHeldUsers: {},
    overviewRequestedAt: 0,
    overviewHoldersRequestedAt: 0,
};

export type WiredMenuOverviewSlice = State & Actions;

export const createWiredMenuOverviewSlice: StateCreator<WiredMenuOverviewSlice, [], [], WiredMenuOverviewSlice> = set => ({
    ...WiredMenuOverviewSliceInitialState,
    patchWiredOverview: patch => set(patch),
});
