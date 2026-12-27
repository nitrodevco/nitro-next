/**
 * The catalogue's pet calls, made by the pet widgets (`PetsCatalogWidget`, `NewPetsCatalogWidget`).
 * The answers reach the open page as widget events.
 */
import { ApproveNameComposer, GetSellablePetPalettesComposer } from '@nitrodevco/nitro-packets';
import { StoreApi } from 'zustand';

import { CatalogSellablePetPalette, CatalogStore } from '#base/context/catalog';
import { Send } from '#base/context/communication';

/** The type of a pet's name, the only one the catalogue sends. */
export const APPROVE_NAME_TYPE_PET = 1;

/** `ApproveNameMessage` answers. */
export const approveName = (send: Send, name: string, type: number) => send(new ApproveNameComposer({ name, type }));

/**
 * `undefined` when the catalogue has none for the product code yet: the server is asked, and the
 * widgets hear the answer as `SELLABLE_PET_PALETTES`.
 */
export const getSellablePetPalettes = (send: Send, store: StoreApi<CatalogStore>, productCode: string): readonly CatalogSellablePetPalette[] | undefined => {
    const palettes = store.getState().sellablePetPalettes[productCode];

    if (palettes) return palettes.slice();

    send(new GetSellablePetPalettesComposer({ productCode }));

    return undefined;
};
