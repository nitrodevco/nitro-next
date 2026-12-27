/**
 * The bundle discount ruleset: the product view reads it to reset the spinner, and the spinner to
 * count the bonus items. `resetCatalog` leaves it alone, as Flash's reset does, and it is asked for
 * again on the next init.
 */
import { IBundleDiscountRuleset } from '@nitrodevco/nitro-api';
import { StateCreator } from 'zustand';

import { resolveBundleDiscountFlatPriceSteps } from '#base/utils';

type State = {
    /** `undefined` until the server answers. */
    bundleDiscountRuleset: IBundleDiscountRuleset | undefined;
    bundleDiscountFlatPriceSteps: readonly number[];
    bundleDiscountHighestFlatPriceStep: number;
};

type Actions = {
    setBundleDiscountRuleset: (ruleset: IBundleDiscountRuleset) => void;
};

export const CatalogBundleDiscountSliceInitialState: State = {
    bundleDiscountRuleset: undefined,
    bundleDiscountFlatPriceSteps: [],
    bundleDiscountHighestFlatPriceStep: 0,
};

export type CatalogBundleDiscountSlice = State & Actions;

export const createCatalogBundleDiscountSlice: StateCreator<CatalogBundleDiscountSlice, [], [], CatalogBundleDiscountSlice> = set => ({
    ...CatalogBundleDiscountSliceInitialState,
    setBundleDiscountRuleset: (ruleset) => {
        const { steps, highest } = resolveBundleDiscountFlatPriceSteps();

        set({ bundleDiscountRuleset: ruleset, bundleDiscountFlatPriceSteps: steps, bundleDiscountHighestFlatPriceStep: highest });
    },
});
