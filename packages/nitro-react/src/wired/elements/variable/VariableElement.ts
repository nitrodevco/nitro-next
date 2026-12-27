/**
 * What every variable box shares.
 *
 * `initialVariableName` is the name the box was saved with (its string param, or the part before the
 * tab); when it is not empty the header shows "view in menu", which opens
 * `wiredmenu/open/variable_overview/<name>`. `variableType()` is the `WiredVariableTarget` of the
 * variable the box creates; nothing in the Flash client reads it, so it is kept as data on the
 * definition.
 *
 * The name is normalised (spaces as underscores, lower case) when it is read (`readVariableName`),
 * not when it is set: the form starts with the raw string param.
 */
import { WiredVariableAvailability } from '@nitrodevco/nitro-packets';

import { normalizeWiredVariableName } from '../../common/WiredVariableSections';
import type { WiredElementDefinition } from '../../WiredElement';

export interface WiredVariableElementDefinition<F> extends WiredElementDefinition<F> {
    holder: 'variable';
    initialVariableName: (form: F) => string;
    /** The created variable's `WiredVariableTarget`. */
    variableType: (form: F) => number;
}

/** The name the box was opened with and the name section's text. */
export interface WiredVariableElementForm {
    initialVariableName: string;
    /** As typed. */
    name: string;
}

/** Availability 11 or 10: the value outlives the room. */
export const isWiredVariableStored = (availability: number): boolean =>
    (availability === Number(WiredVariableAvailability.Shared)) || (availability === Number(WiredVariableAvailability.Persistent));

/** The base fields of a box opened with `name`. */
export const createVariableElementForm = (name: string): WiredVariableElementForm => ({
    initialVariableName: name,
    name: name,
});

export const readVariableName = (form: WiredVariableElementForm): string => normalizeWiredVariableName(form.name);

/** The name and the box's second text share the string param. */
export const VARIABLE_STRING_PARAM_SPLITTER = '\t';

/** `[ name, text ]`, each `''` when missing. */
export const splitVariableStringParam = (stringParam: string): [ string, string ] => {
    const parts = stringParam.split(VARIABLE_STRING_PARAM_SPLITTER);

    return [ (parts.length > 0) ? parts[0] : '', (parts.length > 1) ? parts[1] : '' ];
};
