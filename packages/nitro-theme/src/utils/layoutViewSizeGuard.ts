/**
 * Keeps a laid-out `NineSliceSprite` or `TilingSprite` from losing its size for good.
 *
 * `@pixi/layout` sizes them by `bounds * (computed / bounds)`. After a pass lays one out at 0 (a
 * window sized to content not yet measured), the next divides by it, giving `NaN` for ever, and the
 * art never draws (`WiredTradingFrame` opened first showed no frame). The guard sets a non-positive
 * axis to 1 before layout, so the computed size, 0 included, is then set exactly.
 */
import { Container, NineSliceSprite, TilingSprite } from 'pixi.js';

type ComputeLayoutData = (this: Container, computedLayout: { width: number; height: number }) => unknown;

let installed = false;

/** Once per page. */
export const guardLayoutViewSizes = (): void => {
    if (installed) return;

    installed = true;

    for (const View of [ NineSliceSprite, TilingSprite ]) {
        const prototype = View.prototype as unknown as { computeLayoutData?: ComputeLayoutData };
        const compute = prototype.computeLayoutData;

        if (typeof compute !== 'function') continue;

        prototype.computeLayoutData = function (this: Container, computedLayout) {
            if (!(this.width > 0)) this.width = 1;
            if (!(this.height > 0)) this.height = 1;

            return compute.call(this, computedLayout);
        };
    }
};
