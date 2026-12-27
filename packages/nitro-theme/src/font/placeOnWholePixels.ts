import { Sprite } from 'pixi.js';

/** The part of `@pixi/layout`'s `computeLayoutData` result this changes: the object fit's offset in the view's box. */
interface LayoutViewData {
    offsetX: number;
    offsetY: number;
}

type ComputeLayoutData = (this: Sprite, computedLayout: unknown) => LayoutViewData;

const placed = new WeakSet<Sprite>();

/**
 * Floors the object fit offset, as `TextSkinRenderer.draw` puts text at whole pixels. `@pixi/layout`
 * leaves it unrounded, so a field an odd number of pixels narrower than its window lands on a half
 * pixel, where `roundPixels` rounds each edge on its own and some GPUs drop or double a glyph
 * column. Patches the sprite's own `computeLayoutData`, once per sprite.
 */
export const placeOnWholePixels = (sprite: Sprite): void => {
    if (placed.has(sprite)) return;

    const view = sprite as unknown as { computeLayoutData?: ComputeLayoutData };
    const compute = view.computeLayoutData;

    if (typeof compute !== 'function') return;

    placed.add(sprite);

    view.computeLayoutData = function (this: Sprite, computedLayout: unknown) {
        const data = compute.call(this, computedLayout);

        return { ...data, offsetX: Math.floor(data.offsetX), offsetY: Math.floor(data.offsetY) };
    };
};
