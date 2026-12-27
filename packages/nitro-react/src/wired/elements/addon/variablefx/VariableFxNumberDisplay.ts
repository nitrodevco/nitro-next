/**
 * The Variable FX add-on for number displays, category 5 (the value as digits). It has no value
 * range, adds an int param at 21, the icon alignment (`VariableFxIconAlignment`), and keeps the
 * icon's id in the string param. Everything else is `VariableFxAddon`'s.
 */
import { AddonCodes } from '../addonCodes';
import { createVariableFxAddon } from './VariableFxAddon';

export const variableFxNumberDisplayAddon = createVariableFxAddon({
    code: AddonCodes.VARIABLE_FX_NUMBER_DISPLAY,
    categoryId: 5,
    extraIntParam: 'iconAlignment',
    iconStringParam: true,
});
