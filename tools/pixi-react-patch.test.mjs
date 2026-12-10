/**
 * The patched `@pixi/react` (`.yarn/patches/@pixi-react-*.patch`), which a version update has to carry
 * over:
 *
 * - `diffProps`: a prop passed as `undefined` is an unset prop. Assigned as-is,
 *   `alpha={cond ? 0.5 : undefined}` left `container.alpha = undefined`, which renders nothing; it is
 *   skipped on creation and resets to the instance's default on an update.
 * - `removeChild`: React removes only the topmost host instance of a subtree, and a plain `destroy()`
 *   left its descendants - and each one's @pixi/layout Yoga node - undestroyed. The descendants React
 *   made are destroyed with it; a child added imperatively is detached and left to whoever added it.
 *
 * The helpers are not in the package's `exports`, so they are loaded by path - the CommonJS build, as
 * the ES one imports `react-reconciler/constants` without the extension Node asks for.
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
// The helpers' own Pixi: the CommonJS build, whose classes are not the ES build's.
const { Container } = require('pixi.js');

const helpers = path.join(path.dirname(require.resolve('@pixi/react')), 'helpers');
const helper = name => require(path.join(helpers, `${name}.js`))[name];

const applyProps = helper('applyProps');
const diffProps = helper('diffProps');
const removeChild = helper('removeChild');

/** A container as the reconciler leaves one: marked as its own. */
const reactContainer = () => {
    const container = new Container();

    container.__pixireact = { filters: [], parent: null, root: null, type: 'container' };

    return container;
};

await test('a prop passed as undefined on creation is not written over the default', () => {
    const container = reactContainer();

    assert.deepEqual(diffProps({ alpha: undefined, x: 4 }).changes.map(([ key ]) => key), [ 'x' ]);

    applyProps(container, { alpha: undefined, x: 4 });

    assert.equal(container.alpha, 1);
    assert.equal(container.x, 4);
});

await test('a prop turning undefined on an update resets to the default', () => {
    const container = reactContainer();

    applyProps(container, { alpha: 0.5, visible: false });
    assert.equal(container.alpha, 0.5);

    applyProps(container, diffProps({ alpha: undefined, visible: undefined }, { alpha: 0.5, visible: false }, true));

    assert.equal(container.alpha, 1);
    assert.equal(container.visible, true);
});

await test('a prop that stays undefined is no change', () => {
    assert.deepEqual(diffProps({ alpha: undefined }, { alpha: undefined }, true).changes, []);
    assert.deepEqual(diffProps({ alpha: undefined }, {}, true).changes, []);
});

await test('an event handler turning undefined is taken off', () => {
    const container = reactContainer();
    const handler = () => {};

    applyProps(container, { onPointerTap: handler });
    assert.equal(container.onpointertap, handler);

    applyProps(container, diffProps({ onPointerTap: undefined }, { onPointerTap: handler }, true));

    assert.ok(!container.onpointertap);
});

await test('removing a subtree destroys the descendants React made and detaches the others', () => {
    const parent = reactContainer();
    const removed = reactContainer();
    const nested = reactContainer();
    const deepest = reactContainer();
    const imperative = new Container();
    const imperativeChild = new Container();

    parent.addChild(removed);
    removed.addChild(nested, imperative);
    nested.addChild(deepest);
    imperative.addChild(imperativeChild);

    removeChild(parent, removed);

    assert.equal(parent.children.length, 0);

    for (const container of [ removed, nested, deepest ]) assert.equal(container.destroyed, true);

    assert.equal(imperative.destroyed, false);
    assert.equal(imperative.parent, null);
    assert.equal(imperativeChild.parent, imperative);
});
