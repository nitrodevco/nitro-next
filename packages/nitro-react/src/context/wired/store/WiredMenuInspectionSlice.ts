/**
 * The wired menu's inspection tab: what is being inspected (a furni, a user or the room's globals),
 * the fetch of its variables, the values table's selection and the "add variable" bubble. Per-room
 * state like the rest of the menu (see `WiredMenuSlice`).
 */
import type { IWiredObjectInspectionData, IWiredVariable } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

/** Nothing inspected. */
export const WIRED_INSPECTION_STATE_NOTHING = 0;
/** `WiredGetVariablesForObject` is out. */
export const WIRED_INSPECTION_STATE_FETCHING = 1;
/** The values are in, the variables they belong to are being synchronized. */
export const WIRED_INSPECTION_STATE_AWAITING_VARIABLES = 2;
export const WIRED_INSPECTION_STATE_DISPLAYING = 3;

/**
 * What the preview shows: nothing, the instruction for the selected type, the global placeholder, or
 * the inspected furni (by object id, negative for a wall item) or user (by room index). It changes
 * only where Flash updates the preview, so a fetch in flight keeps the previous object on screen.
 */
export type WiredInspectionPreview =
    | { kind: 'none' }
    | { kind: 'furni_instructions' }
    | { kind: 'user_instructions' }
    | { kind: 'global' }
    | { kind: 'furni'; objectId: number }
    | { kind: 'user'; userIndex: number };

/** One row of the variable values table, without Flash's display flags. */
export interface WiredVariableValueRow {
    variable: IWiredVariable;
    value: number;
}

type State = {
    /** Furni (0), user (1) or global (-10); the picker starts on furni. */
    inspectionType: number;
    /** Pinned: a selection in the room no longer replaces what is inspected. */
    inspectionPinned: boolean;
    inspectionState: number;
    inspectionData: IWiredObjectInspectionData | null;
    /** The room's variables by id, as the synchronizer last delivered them. */
    inspectionVariablesById: Record<string, IWiredVariable>;
    /** The table's rows: cleared with nothing inspected, left alone while a fetch is out. */
    inspectionRows: WiredVariableValueRow[];
    /** The table shows the same object it showed last, so a changed value flashes. */
    inspectionHighlightChanges: boolean;
    /** The source type and object the table last showed. */
    inspectionShownType: number;
    inspectionShownObjectId: number;
    /** The selected row's variable id. */
    inspectionSelectedId: string | null;
    /** The index of a row being deleted, so the row that takes its place is selected when it goes. */
    inspectionDeleteIndex: number;
    /** The furni whose wired boxes "highlight wireds" lit up; -1 for none. */
    inspectionHighlightingFor: number;
    /** The box ids this tab has lit up. */
    inspectionHighlightedWireds: number[];
    /** The "add variable" bubble is showing. */
    inspectionCreateBubble: boolean;
    /** The variables the bubble's picker offers. */
    inspectionCreateVariables: IWiredVariable[];
    /** `performance.now()` of the last request, for the 500 ms poll. */
    inspectionRequestedAt: number;
    inspectionPreview: WiredInspectionPreview;
};

type Actions = {
    patchWiredInspection: (patch: Partial<State>) => void;
};

export const WiredMenuInspectionSliceInitialState: State = {
    inspectionType: 0,
    inspectionPinned: false,
    inspectionState: WIRED_INSPECTION_STATE_NOTHING,
    inspectionData: null,
    inspectionVariablesById: {},
    inspectionRows: [],
    inspectionHighlightChanges: false,
    inspectionShownType: -1,
    inspectionShownObjectId: 0,
    inspectionSelectedId: null,
    inspectionDeleteIndex: -1,
    inspectionHighlightingFor: -1,
    inspectionHighlightedWireds: [],
    inspectionCreateBubble: false,
    inspectionCreateVariables: [],
    inspectionRequestedAt: 0,
    inspectionPreview: { kind: 'furni_instructions' },
};

export type WiredMenuInspectionSlice = State & Actions;

export const createWiredMenuInspectionSlice: StateCreator<WiredMenuInspectionSlice, [], [], WiredMenuInspectionSlice> = set => ({
    ...WiredMenuInspectionSliceInitialState,
    patchWiredInspection: patch => set(patch),
});
