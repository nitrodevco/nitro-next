/**
 * `SelectorFilter` for the furni the stack's selectors pick; see it for the params
 * (`wf_xtra_filter_furni`).
 */
import { AddonCodes } from './addonCodes';
import { createSelectorFilterAddon } from './SelectorFilter';

export const furniSelectorFilterAddon = createSelectorFilterAddon(AddonCodes.FURNI_SELECTOR_FILTER);
