/**
 * Which targeted offer view is up, at most one of the dialog, the mall dialog, a minimized view (a
 * toolbar extension) and the purchase confirmation, plus the dialog's layout and quantity.
 *
 * `quantity` is 1 in a new dialog, then what `quantity_input` holds (`NaN` while the field is empty,
 * as in Flash). While the confirmation is up, it is the quantity the confirmation was opened with.
 */
import { StateCreator } from 'zustand';

export type TargetedOfferViewName = 'dialog' | 'minimized' | 'confirmation' | 'mallDialog' | 'mallMinimized';

/** The default dialog layout. */
export const TARGETED_OFFER_DIALOG_LAYOUT = 'targeted_offer_dialog_xml';

/** The one other dialog layout the catalogue carries, which `targeted.offer.override.layout.<id>` names. */
export const TARGETED_OFFER_DIALOG_VARIATION_LAYOUT = 'targeted_offer_dialog_variation_xml';

export type TargetedOfferDialogLayout = typeof TARGETED_OFFER_DIALOG_LAYOUT | typeof TARGETED_OFFER_DIALOG_VARIATION_LAYOUT;

/**
 * Tracking states, sent with `SetTargetedOfferStateComposer` and `ShopTargetedOfferViewedComposer`
 * and read off an offer. An offer in state 4 is minimized. A rejected mall offer is dropped, and one
 * in state 0, 5 or 6 is opened.
 */
export const TARGETED_OFFER_STATE_MAXIMIZED = 1;
export const TARGETED_OFFER_STATE_REJECTED = 2;
export const TARGETED_OFFER_STATE_MINIMIZED = 4;
export const TARGETED_OFFER_STATE_SELECTED = 5;
export const TARGETED_OFFER_STATE_PREVIEWED = 6;

type State = {
    view: TargetedOfferViewName | null;
    dialogLayout: TargetedOfferDialogLayout;
    quantity: number;
};

type Actions = {
    /** A new dialog starts at quantity 1. */
    showDialogView: (dialogLayout: TargetedOfferDialogLayout) => void;
    showMinimizedView: () => void;
    showConfirmationView: (quantity: number) => void;
    showMallDialogView: () => void;
    showMallMinimizedView: () => void;
    setQuantity: (quantity: number) => void;
    hideView: () => void;
};

export const TargetedOfferViewSliceInitialState: State = {
    view: null,
    dialogLayout: TARGETED_OFFER_DIALOG_LAYOUT,
    quantity: 1,
};

export type TargetedOfferViewSlice = State & Actions;

export const createTargetedOfferViewSlice: StateCreator<TargetedOfferViewSlice, [], [], TargetedOfferViewSlice> = set => ({
    ...TargetedOfferViewSliceInitialState,
    showDialogView: dialogLayout => set({ view: 'dialog', dialogLayout, quantity: 1 }),
    showMinimizedView: () => set({ view: 'minimized' }),
    showConfirmationView: quantity => set({ view: 'confirmation', quantity }),
    showMallDialogView: () => set({ view: 'mallDialog' }),
    showMallMinimizedView: () => set({ view: 'mallMinimized' }),
    setQuantity: quantity => set({ quantity }),
    hideView: () => set({ view: null }),
});
