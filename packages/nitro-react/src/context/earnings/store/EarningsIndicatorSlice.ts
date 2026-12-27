/**
 * What the vault keeps for the whole session besides its view (`EarningsController`): whether the
 * purse's earnings button shows its unseen dot, whether the session's first income reward status is
 * still to come, and whether the view was ever built.
 *
 * As in Flash, once the vault has been opened, reward notifications refresh the status for the rest
 * of the session, open or not; hence `viewCreated`.
 */
import { StateCreator } from 'zustand';

type State = {
    showingIndicator: boolean;
    /** True until the session's first `IncomeRewardStatusMessage` has been read. */
    awaitingFirstStatus: boolean;
    viewCreated: boolean;
};

type Actions = {
    /** Sets `showingIndicator`; the purse follows it. */
    setShowingIndicator: (showingIndicator: boolean) => void;
    setAwaitingFirstStatus: (awaitingFirstStatus: boolean) => void;
    setViewCreated: (viewCreated: boolean) => void;
};

export const EarningsIndicatorSliceInitialState: State = {
    showingIndicator: false,
    awaitingFirstStatus: true,
    viewCreated: false,
};

export type EarningsIndicatorSlice = State & Actions;

export const createEarningsIndicatorSlice: StateCreator<EarningsIndicatorSlice, [], [], EarningsIndicatorSlice> = set => ({
    ...EarningsIndicatorSliceInitialState,
    setShowingIndicator: showingIndicator => set({ showingIndicator }),
    setAwaitingFirstStatus: awaitingFirstStatus => set({ awaitingFirstStatus }),
    setViewCreated: viewCreated => set({ viewCreated }),
});
