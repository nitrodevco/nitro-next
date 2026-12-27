/**
 * A box saved with a source type its own type picker does not offer keeps it, as in Flash, instead
 * of saving the picker's first option, which would send furni (`docs/wired.md`, "A source type the
 * picker does not offer").
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { progressAchievementAction } from '../../src/wired/elements/action/ProgressAchievement';
import { hasVariableCondition } from '../../src/wired/elements/condition/HasVariable';
import { variableValueCondition } from '../../src/wired/elements/condition/VariableValue';
import { createWithVariableSelector } from '../../src/wired/elements/selector/WithVariable';

const FURNI = 0;
/** No picker offers it: furni, users, global and context are the most any of these list. */
const UNOFFERED = 99;

const context = () => ({
    localize: key => key,
    // `wired.variables.context_visible` off, as on a hotel that has not turned it on.
    configBoolean: () => false,
    configString: () => '',
    menuEnabled: true,
    hasWritePermission: true,
    userId: 1,
    roomId: 1,
    guildMemberships: [],
    achievementsInRoom: [],
    roomVariables: [],
    elementMemory: () => ({}),
});

const triggerable = intParams => ({
    intParams,
    variableIds: [],
    stringParam: '',
    stuffIds: [],
    stuffIds2: [],
    wiredContext: { roomVariablesList: { hash: 1, variables: [] } },
});

const saved = (definition, intParams) => definition.readIntParams(definition.createForm(triggerable(intParams), context()), context());

void test('the variable conditions save an unoffered merged type as it was', () => {
    assert.equal(saved(hasVariableCondition, [ UNOFFERED ])[0], UNOFFERED);

    const ints = saved(variableValueCondition, [ UNOFFERED, 0, 0, 0, 0, UNOFFERED, 0 ]);

    assert.equal(ints[0], UNOFFERED);
    assert.equal(ints[5], UNOFFERED);
});

void test('a variable reference action saves an unoffered target as it was', () => {
    assert.equal(saved(progressAchievementAction, [ 0, 1, 0, UNOFFERED ])[3], UNOFFERED);
});

void test('with variable saves an unoffered reference target as it was', () => {
    assert.equal(saved(createWithVariableSelector(1, FURNI), [ 0, 2, 0, 0, UNOFFERED, 0 ])[4], UNOFFERED);
});
