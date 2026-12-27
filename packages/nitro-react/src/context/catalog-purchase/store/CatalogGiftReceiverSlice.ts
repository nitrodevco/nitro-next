/**
 * Who the next gift goes to when the purchase names no one (`HabboCatalog.giftReceiver`). A
 * present's `give_gift_button` sets it to the sender of the present being opened, which fills the
 * gift dialog's name, and giving a gift clears it.
 *
 * It is on the app-wide store because the room's present widgets set it, outside the catalogue
 * window.
 */
import { StateCreator } from 'zustand';

type State = {
    giftReceiver: string | undefined;
};

type Actions = {
    setGiftReceiver: (giftReceiver: string | undefined) => void;
};

export const CatalogGiftReceiverSliceInitialState: State = {
    giftReceiver: undefined,
};

export type CatalogGiftReceiverSlice = State & Actions;

export const createCatalogGiftReceiverSlice: StateCreator<CatalogGiftReceiverSlice, [], [], CatalogGiftReceiverSlice> = set => ({
    ...CatalogGiftReceiverSliceInitialState,
    setGiftReceiver: giftReceiver => set({ giftReceiver }),
});
