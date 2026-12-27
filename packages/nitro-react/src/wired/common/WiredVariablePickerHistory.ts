/**
 * The variables a user picked recently, per room and per variable target, newest first and capped,
 * for the picker's "recent" tab (`NewVariablePickerHelper`). It lives as long as the client does.
 *
 * Flash records a variable whenever a form is read, on save and on copy. Reading a form is a pure
 * function here, so the caller that reads it records the result: `rememberPickedVariables(roomId,
 * definition.readVariableIds(form, ctx), roomVariables)`. Ids that are no variable of the room (the
 * `n` placeholder of an unused slot) are skipped.
 *
 * This is a store outside React, read through `useSyncExternalStore`. Lists are replaced, never
 * mutated, so a list that was handed out stays a valid snapshot.
 */
import { IWiredVariable } from '@nitrodevco/nitro-packets';

import { findVariableById } from './WiredUtil';

const MAX_HISTORY = 20;

const EMPTY: readonly string[] = [];

/** Variable ids by room id, then by variable target. */
const historyByRoom = new Map<number, Map<number, readonly string[]>>();
const listeners = new Set<() => void>();

export const subscribeVariablePickerHistory = (listener: () => void): (() => void) => {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
};

/** Nothing outside a room (`roomId` 0). */
export const getVariablePickerHistory = (roomId: number, target: number): readonly string[] =>
    historyByRoom.get(roomId)?.get(target) ?? EMPTY;

/** Moves the variable to the front of its target's list. */
export const addToVariablePickerHistory = (roomId: number, variable: IWiredVariable): void => {
    if (roomId === 0) return;

    let byTarget = historyByRoom.get(roomId);

    if (!byTarget) {
        byTarget = new Map();

        historyByRoom.set(roomId, byTarget);
    }

    const previous = byTarget.get(variable.variableTarget) ?? EMPTY;
    const next = [ variable.variableId, ...previous.filter(variableId => variableId !== variable.variableId) ].slice(0, MAX_HISTORY);

    byTarget.set(variable.variableTarget, next);

    for (const listener of listeners) listener();
};

/** Records the pick of every picker of a form, given the ids the form was read to. */
export const rememberPickedVariables = (roomId: number, variableIds: readonly string[], roomVariables: readonly IWiredVariable[] | null | undefined): void => {
    if (!roomVariables) return;

    for (const variableId of variableIds) {
        const variable = findVariableById(roomVariables, variableId);

        if (variable) addToVariablePickerHistory(roomId, variable);
    }
};
