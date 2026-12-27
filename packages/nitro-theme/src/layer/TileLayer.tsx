import { Ref } from 'react';

import { BoxLayout } from '../Box';
import { tintedLayerTexture, usePixiTexture } from '../hooks';
import { FillLayout, ThemeTintMode } from '../utils';
import { LayerNodeProps } from './layerLayout';

export interface TileLayerProps extends LayerNodeProps {
    textureKey: string | undefined;
    tintColor?: string;
    /** How `tintColor` colours it (`ThemeTintMode`): multiply unless `subtract`. */
    tintMode?: ThemeTintMode;
    layout?: BoxLayout;
}

/** One theme sprite repeated over its parent's box - a `tiled` skin entity. */
export const TileLayer = ({ textureKey, tintColor, tintMode, layout, ref, alpha, visible }: TileLayerProps) => {
    // `TilingSprite` needs a texture that is its own source (see `getStandaloneThemeTexture`).
    const texture = usePixiTexture(textureKey, { standalone: true });

    if (!texture) return null;

    const drawn = tintedLayerTexture(texture, tintColor, tintMode);

    return (
        <pixiTilingSprite
            ref={ref as Ref<never>}
            texture={drawn.texture}
            tint={drawn.tint}
            alpha={alpha}
            visible={visible}
            eventMode="none"
            layout={layout ?? FillLayout}
        />
    );
};
