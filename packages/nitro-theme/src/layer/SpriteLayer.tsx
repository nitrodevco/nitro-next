import { Ref } from 'react';

import { BoxLayout } from '../Box';
import { getCroppedTexture, tintedLayerTexture, usePixiTexture } from '../hooks';
import { FillLayout, SpriteFrame, spriteLayoutFromFrame, ThemeTintMode } from '../utils';
import { LayerNodeProps } from './layerLayout';

export interface SpriteLayerProps extends LayerNodeProps {
    textureKey: string | undefined;
    /**
     * A sub-region of the texture (a shared spritesheet) to show instead of all of it, so a variant
     * table can declare it.
     */
    frame?: SpriteFrame;
    tintColor?: string;
    /** How `tintColor` colours it (`ThemeTintMode`): multiply unless `subtract`. */
    tintMode?: ThemeTintMode;
    layout?: BoxLayout;
}

/** One theme sprite (or a `frame` of it) filling its parent's box, or at the frame's own size. */
export const SpriteLayer = ({ textureKey, frame, tintColor, tintMode, layout, ref, alpha, visible }: SpriteLayerProps) => {
    const baseTexture = usePixiTexture(textureKey);
    const texture = baseTexture && frame ? getCroppedTexture(baseTexture, frame) : baseTexture;

    if (!texture) return null;

    const drawn = tintedLayerTexture(texture, tintColor, tintMode);

    return (
        <pixiSprite
            ref={ref as Ref<never>}
            texture={drawn.texture}
            tint={drawn.tint}
            alpha={alpha}
            visible={visible}
            eventMode="none"
            layout={spriteLayoutFromFrame(frame, layout) ?? FillLayout}
        />
    );
};
