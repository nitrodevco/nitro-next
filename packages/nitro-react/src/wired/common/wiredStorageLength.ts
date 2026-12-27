/**
 * The stored lengths a box may not exceed, checked before saving by the boxes that can reach them:
 * the int params and the variable ids, each joined with `|`, and the string param's UTF-8 length,
 * whose limit each box sets itself.
 */

/** The int params joined with `|`. */
const MAX_INT_PARAMS_STORAGE_LENGTH = 400;
/** The variable ids joined with `|`. */
const MAX_VARIABLE_IDS_STORAGE_LENGTH = 240;

export const utf8Length = (text: string): number => new TextEncoder().encode(text).length;

export const fitsWiredParamStorage = (intParams: readonly number[], variableIds: readonly string[]): boolean =>
    (intParams.join('|').length <= MAX_INT_PARAMS_STORAGE_LENGTH) && (variableIds.join('|').length <= MAX_VARIABLE_IDS_STORAGE_LENGTH);
