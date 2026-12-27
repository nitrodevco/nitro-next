import assert from 'node:assert/strict';
import { test } from 'node:test';

import { IWiredVariable } from '@nitrodevco/nitro-packets';

import { createVariablePickerState, finalizePickerSelection } from '../../src/wired/common/WiredVariablePickerModel';
import { changeVariableAction } from '../../src/wired/elements/action/ChangeVariable';
import { giveVariableAction } from '../../src/wired/elements/action/GiveVariable';
import { placeFurniAction } from '../../src/wired/elements/action/PlaceFurni';
import { WiredTriggerable } from '../../src/wired/WiredTriggerable';

// A box's `readVariableIds` sends a picked variable only while the room's list still has it, and "n"
// otherwise, as the official client does (`VariablePickerPreset.finalizeSelection`).

const FURNI = 0;

const variable = (variableId: string, variableName: string) => ({
    variableId,
    variableName,
    variableTarget: FURNI,
    variableType: 0,
    isInvisible: false,
    hasValue: true,
    canWriteValue: true,
    canCreateAndDelete: true,
    hasTextConnector: false,
}) as unknown as IWiredVariable;

const kept = variable('11', 'kept');
const deleted = variable('22', 'deleted');
const before = [ kept, deleted ];
const after = [ kept ];

const context = (roomVariables: IWiredVariable[]) => ({
    localize: key => key,
    configBoolean: () => false,
    configString: () => '',
    configHas: () => false,
    menuEnabled: true,
    hasWritePermission: true,
    userId: 1,
    roomId: 1,
    guildMemberships: [],
    achievementsInRoom: [],
    roomVariables,
    elementMemory: () => ({}),
});

const read = (definition, form, roomVariables) => definition.readVariableIds(form, context(roomVariables));

const triggerable = (intParams: number[], variableIds: string[]) => ({
    intParams,
    variableIds,
    stringParam: '',
    stuffIds: [],
    stuffIds2: [],
    wiredContext: { roomVariablesList: { hash: 1, variables: before } },
}) as unknown as WiredTriggerable;

void test('finalizePickerSelection sends only a variable the list still has', () => {
    const picker = createVariablePickerState(before, deleted.variableId, FURNI);

    assert.equal(finalizePickerSelection(before, picker), deleted.variableId);
    assert.equal(finalizePickerSelection(after, picker), 'n');
    assert.equal(finalizePickerSelection(before, createVariablePickerState(before, '', FURNI)), 'n');
    assert.equal(finalizePickerSelection(after, createVariablePickerState(before, kept.variableId, FURNI)), kept.variableId);
    // No list to check against: the id `init` kept is passed through.
    assert.equal(finalizePickerSelection(undefined, createVariablePickerState(undefined, 'n', FURNI)), 'n');
});

// GiveVariable sends `[ picker, option == 1 ? reference : "n" ]`.
void test('GIVE_VARIABLE drops a deleted variable and sends "n" for a typed initial value', () => {
    const form = giveVariableAction.createForm(triggerable([ FURNI, 0, 0, 0 ], [ deleted.variableId ]), context(before));

    assert.deepEqual(read(giveVariableAction, form, before), [ deleted.variableId, 'n' ]);
    assert.deepEqual(read(giveVariableAction, form, after), [ 'n', 'n' ]);

    const keptForm = giveVariableAction.createForm(triggerable([ FURNI, 0, 0, 0 ], [ kept.variableId ]), context(before));

    assert.deepEqual(read(giveVariableAction, keptForm, after), [ kept.variableId, 'n' ]);
});

void test('a picker and a value-or-variable section (CHANGE_VARIABLE) are finalized one by one', () => {
    // [ target, operator, option (1 = variable), value high, value low, reference target ]
    const form = changeVariableAction.createForm(triggerable([ FURNI, 0, 1, 0, 0, FURNI ], [ kept.variableId, deleted.variableId ]), context(before));

    assert.deepEqual(read(changeVariableAction, form, before), [ kept.variableId, deleted.variableId ]);
    assert.deepEqual(read(changeVariableAction, form, after), [ kept.variableId, 'n' ]);
});

void test('PLACE_FURNI keeps WiredVariable.§_-i8§ for an unused picker and finalizes a used one', () => {
    // [ ..., spawn with variable, value option, value, value target ]
    const spawning = placeFurniAction.createForm(triggerable([ 0, 0, 0, 0, 0, 0, 1, 0, 0, FURNI ], [ deleted.variableId, 'n' ]), context(before));
    const idle = placeFurniAction.createForm(triggerable([ 0, 0, 0, 0, 0, 0, 0, 0, 0, FURNI ], [ deleted.variableId, 'n' ]), context(before));

    assert.deepEqual(read(placeFurniAction, spawning, before), [ deleted.variableId, 'n' ]);
    assert.deepEqual(read(placeFurniAction, spawning, after), [ 'n', 'n' ]);
    assert.deepEqual(read(placeFurniAction, idle, after), [ 'n', 'n' ]);
});
