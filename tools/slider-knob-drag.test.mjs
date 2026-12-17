/**
 * `useSliderKnobDrag`: the knob moves from where it was pressed as far as the pointer has, held to
 * its track, unrounded, and the release reaches `onEnd`. A template's `slider_button` is a drag target
 * of the theme's too: `SLIDER_KNOB_BINDING` keeps `useDragTarget` from moving it a second time.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { loadModule } from './load-source.mjs';

const load = () => {
    const source = readFileSync(new URL('../packages/nitro-react/src/hooks/useSliderKnobDrag.ts', import.meta.url), 'utf8');
    const drags = [];

    const exports = loadModule(source, (name) => {
        if (name === '#base/theme') return { ClientToStage: value => value };
        if (name === '#base/utils') return { clamp: (value, min, max) => Math.min(Math.max(value, min), max) };
        if (name === './useWindowPointerDrag') return { useWindowPointerDrag: () => ({ start: (pointerId, handlers) => drags.push({ pointerId, handlers }), stop: () => {} }) };

        throw new Error(`Unexpected dependency: ${name}`);
    });

    return { knob: exports.useSliderKnobDrag(), drags, binding: exports.SLIDER_KNOB_BINDING };
};

await test('the knob follows the pointer from where it was pressed, held to its track', () => {
    const { knob, drags } = load();
    const xs = [];
    let ended = 0;

    knob.start({ pointerId: 3, clientX: 100 }, 40, 186, { onMove: x => xs.push(x), onEnd: () => ended++ });

    assert.equal(drags[0].pointerId, 3);

    for (const clientX of [ 110.5, 50, 400 ]) drags[0].handlers.onMove({ clientX });
    drags[0].handlers.onEnd({});

    assert.deepEqual(xs, [ 50.5, 0, 186 ]);
    assert.equal(ended, 1);
});

/** The theme's drag of a 24 wide button on a 312 wide track, pressed at 100 and moved to each `clientX`. */
const dragTarget = (options, moves) => {
    const source = readFileSync(new URL('../packages/nitro-theme/src/drag/useDragTarget.ts', import.meta.url), 'utf8').replaceAll('import.meta.env.DEV', 'false');
    const drags = [];
    const offsets = [];

    const { useDragTarget } = loadModule(source, {
        react: { useRef: current => ({ current }), useState: value => [ value, next => offsets.push(next.x) ] },
        '../hooks/useLatest': { useLatest: current => ({ current }) },
        '../hooks/useWindowPointerDrag': { useWindowPointerDrag: () => ({ start: (pointerId, handlers) => drags.push(handlers) }) },
        '../utils/GetPixelRatio': { ClientToStage: value => value, GetDesktopSize: () => ({ width: 1024, height: 768 }) },
        './dragCutOff': {},
    });
    const target = useDragTarget(true, { boundToParentRect: true, ...options });

    target.attach({
        layout: { computedLayout: { left: 144, top: 0, width: 24, height: 24 } },
        parent: { toLocal: point => point, layout: { computedLayout: { left: 0, top: 0, width: 312, height: 24 } } },
    });
    target.controller.begin({ pointerId: 3, clientX: 100, clientY: 0, global: { x: 100, y: 0 } });

    for (const clientX of moves) drags[0].onMove({ clientX, clientY: 0 });
    drags[0].onEnd({});

    return { offset: target.offset.x, offsets };
};

await test('a template\'s knob the view moves is not moved by the theme as well', () => {
    const { binding } = load();

    // Without the binding the theme adds its own move and keeps it once the knob is let go.
    assert.deepEqual(dragTarget({}, [ 120, 152 ]).offsets, [ 20, 52 ]);
    assert.deepEqual(dragTarget(binding, [ 120, 152 ]), { offset: 0, offsets: [] });
});
