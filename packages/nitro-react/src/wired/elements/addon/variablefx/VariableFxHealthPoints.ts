/**
 * The Variable FX add-on for health points, category 0 (a health bar, one heart filling up, stacked
 * hearts or a thermometer). Everything else is `VariableFxAddon`'s.
 */
import { AddonCodes } from '../addonCodes';
import { createVariableFxAddon } from './VariableFxAddon';

export const variableFxHealthPointsAddon = createVariableFxAddon({
    code: AddonCodes.VARIABLE_FX_HEALTH_POINTS,
    categoryId: 0,
});
