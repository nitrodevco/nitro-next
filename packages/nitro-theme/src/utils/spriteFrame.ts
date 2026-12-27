import { BoxLayout } from '../Box';

/** A rect inside a texture - the part of a sheet (an icon set, a skin) a sprite draws. */
export interface SpriteFrame {
    x: number;
    y: number;
    width: number;
    height: number;
}

/**
 * A `frame` defaults the sprite layer to its crop size rather than filling its box; the caller's
 * `layout` still wins. For `SpriteLayer.tsx` and `BackgroundLayer.tsx`.
 */
export const spriteLayoutFromFrame = (frame: SpriteFrame | undefined, layout: BoxLayout | undefined): BoxLayout | undefined =>
    frame ? { width: frame.width, height: frame.height, ...layout } : layout;
