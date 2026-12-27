/**
 * How a skin layer is placed in its component's box: by insets (`insetLayout`), or as the single
 * object standing in for the component (`LayerNodeProps`, `leafBoxLayout`).
 */
import { Container as PixiContainer } from 'pixi.js';
import { Ref } from 'react';

import { BoxLayout } from '../Box';
import type { BackgroundLayerConfig } from './BackgroundLayer';

export interface LayerInsets {
    left?: number;
    top?: number;
    right?: number;
    bottom?: number;
    width?: number;
    height?: number;
}

/**
 * For a layer drawn as one object standing in for its component's box (an empty `Border`): the
 * component's ref, alpha and visibility go on the drawn node.
 */
export interface LayerNodeProps {
    ref?: Ref<PixiContainer>;
    alpha?: number;
    visible?: boolean;
}

/**
 * The absolute box of a skin piece placed by insets: pinned, sized or stretched between two edges.
 *
 * An axis pinned at both ends with no size is `'auto'`, so Yoga sizes it from the insets.
 * `@pixi/layout`'s leaf default `'intrinsic'` would fix it at the size it first drew.
 */
export const insetLayout = ({ left, top, right, bottom, width, height }: LayerInsets): BoxLayout => ({
    position: 'absolute',
    left,
    top,
    right,
    bottom,
    width: width ?? (((left !== undefined) && (right !== undefined)) ? 'auto' : undefined),
    height: height ?? (((top !== undefined) && (bottom !== undefined)) ? 'auto' : undefined),
});

/**
 * Whether a layer is exactly one display object filling its box, so it can be the component's box
 * itself (`LayerNodeProps`).
 */
export const isSingleNodeLayer = (layer: BackgroundLayerConfig | undefined): layer is BackgroundLayerConfig => {
    if (!layer) return false;

    if (layer.kind === 'nineSlice') return true;

    // A cut-out frame sizes the sprite by the frame, not by the box.
    if (layer.kind === 'sprite') return !layer.frame;

    return (layer.kind === 'tile') && [ layer.left, layer.top, layer.right, layer.bottom, layer.width, layer.height ].every(value => value === undefined);
};

/**
 * For a box that is a leaf (sprite, nine-slice): unstated sizes are `'auto'`, not `'intrinsic'`,
 * which would size it by its texture.
 */
export const leafBoxLayout = (layout: BoxLayout | undefined): BoxLayout => ({ ...layout, width: layout?.width ?? 'auto', height: layout?.height ?? 'auto' });
