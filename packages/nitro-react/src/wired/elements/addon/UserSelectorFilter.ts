/**
 * `SelectorFilter` for the users the stack's selectors pick; see it for the params
 * (`wf_xtra_filter_users`).
 */
import { AddonCodes } from './addonCodes';
import { createSelectorFilterAddon } from './SelectorFilter';

export const userSelectorFilterAddon = createSelectorFilterAddon(AddonCodes.USER_SELECTOR_FILTER);
