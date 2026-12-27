/**
 * The Variable FX add-on for boss bars, category 4 (a wide health bar, optionally with a skull).
 * Everything else is `VariableFxAddon`'s.
 */
import { AddonCodes } from '../addonCodes';
import { createVariableFxAddon } from './VariableFxAddon';

export const variableFxBossBarAddon = createVariableFxAddon({
    code: AddonCodes.VARIABLE_FX_BOSS_BAR,
    categoryId: 4,
});
