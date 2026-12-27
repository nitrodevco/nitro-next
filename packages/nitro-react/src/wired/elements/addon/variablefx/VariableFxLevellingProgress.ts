/**
 * The Variable FX add-on for levelling progress, category 2 (a level badge with the progress to the
 * next level). It has no value range (the state is fixed to 0 to 100) and adds an int param at 21,
 * the renderer that draws the level's bar (`subRendererId`). Its dialog starts with a usage info
 * section. Everything else is `VariableFxAddon`'s.
 */
import { AddonCodes } from '../addonCodes';
import { createVariableFxAddon } from './VariableFxAddon';

export const variableFxLevellingProgressAddon = createVariableFxAddon({
    code: AddonCodes.VARIABLE_FX_LEVELLING_PROGRESS,
    categoryId: 2,
    extraIntParam: 'subRendererId',
});
