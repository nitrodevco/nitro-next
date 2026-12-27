/**
 * The Variable FX add-on for status bars, category 3 (a bar with a status icon: energy, shield,
 * mana, ...). Everything else is `VariableFxAddon`'s.
 */
import { AddonCodes } from '../addonCodes';
import { createVariableFxAddon } from './VariableFxAddon';

export const variableFxStatusBarAddon = createVariableFxAddon({
    code: AddonCodes.VARIABLE_FX_STATUS_BAR,
    categoryId: 3,
});
