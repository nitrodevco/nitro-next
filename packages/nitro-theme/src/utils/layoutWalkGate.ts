/**
 * Skips `@pixi/layout`'s per-frame layout walk over the stage while nothing in it changed.
 *
 * All layout work goes through `Layout.invalidateRoot`, `forceUpdate` or `setStyle`; those raise a
 * flag. The stage walk runs only when it is up, lowering it first, so changes the walk itself causes
 * get the next frame's. `_updateSize` (the throttled walk noticing a sprite's or text's own size or
 * visibility change) still runs each time, as it raises the flag for those. Renders of other targets
 * walk as before.
 */
import { Layout } from '@pixi/layout';
import { Container } from 'pixi.js';

type LayoutWalker = { updateLayout: (this: LayoutWalker, container: Container) => void };

let pending = true;
let installed = false;

/** So a call raises the flag, before the original runs or after it. */
const raiseOn = <K extends 'invalidateRoot' | 'forceUpdate' | 'setStyle'>(name: K, after = false) => {
    const prototype = Layout.prototype as unknown as Record<K, (this: Layout, ...args: unknown[]) => unknown>;
    const original = prototype[name];

    prototype[name] = function (this: Layout, ...args: unknown[]) {
        if (!after) pending = true;

        const result = original.apply(this, args);

        if (after && (this as unknown as { _forceUpdate?: boolean })._forceUpdate) pending = true;

        return result;
    };
};

/** `renderGate` draws a frame for it. */
export const isLayoutWalkPending = (): boolean => pending;

/** Once per page. */
export const gateLayoutWalk = (renderer: unknown, stage: Container): void => {
    const system = (renderer as { layout?: LayoutWalker }).layout;

    if (installed || !system || (typeof system.updateLayout !== 'function')) return;

    installed = true;

    raiseOn('invalidateRoot');
    raiseOn('forceUpdate');
    raiseOn('setStyle', true);

    const updateLayout = system.updateLayout;

    system.updateLayout = function (this: LayoutWalker, container: Container) {
        if (container === stage) {
            if (!pending) return;

            pending = false;
        }

        updateLayout.call(this, container);
    };
};
