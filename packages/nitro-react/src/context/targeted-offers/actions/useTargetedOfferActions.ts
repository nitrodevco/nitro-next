/**
 * The one targeted offer action a view calls itself: storing the quantity the dialog accepted.
 * Everything that changes the view or talks to the server goes through `targetedOfferCommands`. Read
 * off the store once, so using these causes no re-renders.
 */
import { targetedOfferStore } from '../store/TargetedOfferStore';

const state = targetedOfferStore.getState();

const actions = {
    setQuantity: state.setQuantity,
};

export const useTargetedOfferActions = () => actions;
