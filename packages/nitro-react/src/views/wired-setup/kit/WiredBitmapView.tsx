/**
 * A bitmap the element draws itself, centred in a box of a set size (`BitmapViewPreset`). Leave
 * `interactive` off for a picture; turn it on with `onPress` for one that is clicked.
 */
import { Texture } from 'pixi.js';

import { Box, ThemeImage } from '#base/theme';

import { useWiredDisabled, wiredDisabledAlpha } from './useWiredDisabled';

export interface WiredBitmapViewProps {
    width: number;
    height: number;
    texture?: Texture;
    src?: string;
    onPress?: () => void;
}

export const WiredBitmapView = ({ width, height, texture, src, onPress }: WiredBitmapViewProps) => {
    const disabled = useWiredDisabled();

    return (
        <Box
            eventMode={disabled ? 'none' : undefined}
            cursor={onPress ? 'pointer' : undefined}
            onPointerTap={onPress}
            layout={{ width, height, flexShrink: 0 }}
        >
            {(texture || src) && (
                // Unstretched at the centre, `int((box - bitmap) / 2)`, clipped to the window.
                <ThemeImage
                    texture={texture}
                    src={src}
                    alpha={wiredDisabledAlpha(disabled)}
                    bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center' }}
                    layout={{ width, height }}
                />
            )}
        </Box>
    );
};
