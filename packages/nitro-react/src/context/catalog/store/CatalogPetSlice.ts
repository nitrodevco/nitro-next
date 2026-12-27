/**
 * The pet palettes the catalogue has been told a pet product sells in, keyed by the product code
 * (the pet offer's localization id). The server is asked only for a code with no answer yet.
 * `resetCatalog` keeps them, as Flash's reset does.
 */
import { StateCreator } from 'zustand';

import { CatalogSellablePetPalette } from '../page/CatalogWidgetEvents';

type State = {
    sellablePetPalettes: Readonly<Record<string, readonly CatalogSellablePetPalette[]>>;
};

type Actions = {
    setSellablePetPalettes: (productCode: string, palettes: readonly CatalogSellablePetPalette[]) => void;
};

export const CatalogPetSliceInitialState: State = {
    sellablePetPalettes: {},
};

export type CatalogPetSlice = State & Actions;

export const createCatalogPetSlice: StateCreator<CatalogPetSlice, [], [], CatalogPetSlice> = set => ({
    ...CatalogPetSliceInitialState,
    setSellablePetPalettes: (productCode, palettes) => set(x => ({ sellablePetPalettes: { ...x.sellablePetPalettes, [productCode]: palettes } })),
});
