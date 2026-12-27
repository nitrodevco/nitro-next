/**
 * "Order in FX stack": the config's `stack_order` extra (0 when absent) reaches
 * `StackedAdditionStack.add`, and a higher order comes first inside a layer, before the creation
 * time decides.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { IStackedAddition } from '../../src/room/object/visualization/stacked/IStackedAddition';
import { StackedAdditionStack } from '../../src/room/object/visualization/stacked/StackedAdditionStack';
import { VariableFxConfigData } from '../../src/room/object/visualization/variablefx/VariableFxConfigData';

const addition = (id: number) => ({ id, isPartOfStack: false, dispose: () => {} }) as unknown as IStackedAddition;

void test('a config\'s stack order is its stack_order extra, 0 without one', () => {
    assert.equal(new VariableFxConfigData('c', 's', 'r', 'w', 'x', 0, 1, new Map([ [ 'stack_order', '3' ] ])).stackOrder, 3);
    assert.equal(new VariableFxConfigData('c', 's', 'r', 'w', 'x', 0, 1).stackOrder, 0);
});

void test('inside a layer a higher stack order sorts first, then the older entry', () => {
    const stack = new StackedAdditionStack();

    stack.add(addition(1), 0, 100, 1, 'a', 0);
    stack.add(addition(2), 0, 200, 2, 'b', 5);
    stack.add(addition(3), 0, 50, 3, 'c', 0);
    stack.add(addition(4), 1, 10, 4, 'd', 9);
    stack['sortEntries']();

    assert.deepEqual(stack['_entries'].map(entry => entry.addition!.id), [ 2, 3, 1, 4 ]);
});
