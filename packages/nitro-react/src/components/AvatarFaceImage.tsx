/**
 * An avatar's face: a window over the renderer's own uncropped head image at a direction, moved so
 * the face lands in it. Only directions 2 and 3 have a face position.
 */
import { AvatarGenderType } from '@nitrodevco/nitro-api';
import { Container as PixiContainer } from 'pixi.js';
import { forwardRef } from 'react';

import { Box, BoxLayout } from '#base/theme';

import { AvatarImage } from './AvatarImage';

/** The face's top-left in the head image, by direction; -100 where there is none. */
const FACE_X = [ -100, -100, 21, 21, -100, -100, -100, -100, -100 ];
const FACE_Y = [ -100, -100, 28, 30, -100, -100, -100, -100, -100 ];
/** The face box's size at scale 1. */
export const AVATAR_FACE_SIZE = 50;

export interface AvatarFaceImageProps {
    figure: string;
    gender: AvatarGenderType;
    direction: number;
    scale?: number;
    /** Places the 50x50 (times the scale) face box. */
    layout?: BoxLayout;
}

export const AvatarFaceImage = forwardRef<PixiContainer, AvatarFaceImageProps>(({ figure, gender, direction, scale = 1, layout }, ref) => {
    const size = AVATAR_FACE_SIZE * scale;

    return (
        <Box
            ref={ref}
            layout={{ ...layout, width: size, height: size, overflow: 'hidden', flexShrink: 0 }}
        >
            <AvatarImage
                figure={figure}
                gender={gender}
                headOnly
                direction={direction}
                scale={scale}
                layout={{ position: 'absolute', left: -(FACE_X[direction] ?? 0) * scale, top: -(FACE_Y[direction] ?? 0) * scale }}
            />
        </Box>
    );
});

AvatarFaceImage.displayName = 'AvatarFaceImage';
