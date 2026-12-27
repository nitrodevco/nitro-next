/**
 * A bitmap the collectibles windows turn every frame: the star behind a preview and the loading
 * icon. The ticker turns the sprite directly, so nothing re-renders and no texture is made per
 * angle.
 *
 * `stretched` means the image fills the box; otherwise it sits at its own size in the middle.
 */
import { GetTicker } from '@nitrodevco/nitro-renderer';
import { Sprite, Ticker } from 'pixi.js';
import { useEffect, useRef } from 'react';

import { Box, BoxLayout, useTextureFromUrl } from '#base/theme';

export interface CollectiblesRotatingImageProps {
    /** The bitmap's asset name (`LayoutImage(...)`). */
    src: string;
    /** Degrees per second. */
    speed: number;
    /** It turns only while this is true. */
    active: boolean;
    stretched: boolean;
    alpha?: number;
    tint?: string;
    left: number;
    top: number;
    width: number;
    height: number;
    layout?: BoxLayout;
}

export const CollectiblesRotatingImage = ({ src, speed, active, stretched, alpha = 1, tint, left, top, width, height, layout }: CollectiblesRotatingImageProps) => {
    const texture = useTextureFromUrl(src);
    const spriteRef = useRef<Sprite | null>(null);

    useEffect(() => {
        if (!active) return;

        const tick = (ticker: Ticker) => {
            const sprite = spriteRef.current;

            if (!sprite) return;

            sprite.angle = (sprite.angle + (speed * (ticker.deltaMS / 1000))) % 360;
        };

        GetTicker().add(tick);

        return () => {
            GetTicker().remove(tick);
        };
    }, [ active, speed ]);

    return (
        <Box layout={{ position: 'absolute', left, top, width, height, ...layout }}>
            {texture && (
                <pixiSprite
                    ref={spriteRef}
                    texture={texture}
                    anchor={0.5}
                    x={width / 2}
                    y={height / 2}
                    width={stretched ? width : texture.width}
                    height={stretched ? height : texture.height}
                    alpha={alpha}
                    tint={tint ?? 0xffffff}
                    eventMode="none"
                />
            )}
        </Box>
    );
};
