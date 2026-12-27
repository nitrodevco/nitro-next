/**
 * The Variable FX add-on for progress bars, category 1 (classic, block, striped, arrow or mini bar).
 * Everything else is `VariableFxAddon`'s.
 */
import { AddonCodes } from '../addonCodes';
import { createVariableFxAddon } from './VariableFxAddon';

export const variableFxProgressBarAddon = createVariableFxAddon({
    code: AddonCodes.VARIABLE_FX_PROGRESS_BAR,
    categoryId: 1,
});
