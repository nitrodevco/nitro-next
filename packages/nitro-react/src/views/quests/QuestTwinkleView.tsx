/**
 * The stars that twinkle over a completed campaign's picture: AS3 `HabboQuestEngine.getTwinkleAnimation` -
 * an `Animation` of 15 `Twinkle`s on the dialog's 70x70 `twinkle_bitmap`, the first 800 ms after the
 * dialog shows and each of the others 300 ms after the one before it. Each runs once through
 * `Twinkle.FRAME_SEQUENCE`, 100 ms a frame, at a random place of its own (`onAnimationStart`).
 */
import { useEffect, useState } from 'react';

import { useConfigData } from '#base/context/system';
import { Box, ThemeImage } from '#base/theme';
import { configReader } from '#base/utils';

/** `HabboQuestEngine.TWINKLE_ANIMATION_OBJECT_COUNT`, `TWINKLE_ANIMATION_START_TIME` and `DELAY_BETWEEN_TWINKLE_STARTS`. */
const TWINKLE_COUNT = 15;
const FIRST_TWINKLE_MS = 800;
const TWINKLE_DELAY_MS = 300;

/** `Twinkle.FRAME_DURATION_IN_MSECS` and `FRAME_SEQUENCE`: the `ach_twinkle<n>.png` each frame shows. */
const FRAME_MS = 100;
const FRAME_SEQUENCE = [ 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1 ];

/** `TwinkleImages.IMAGE_COUNT`. */
const IMAGES = [ 1, 2, 3, 4, 5, 6 ];

/** How far from the bitmap's corner a twinkle may be, either way. */
const POSITION_RANGE = 44;

/** Where the animation ends: the last twinkle's last frame over. */
const ANIMATION_MS = FIRST_TWINKLE_MS + ((TWINKLE_COUNT - 1) * TWINKLE_DELAY_MS) + (FRAME_SEQUENCE.length * FRAME_MS);

const randomPosition = () => ({ x: Math.round(Math.random() * POSITION_RANGE), y: Math.round(Math.random() * POSITION_RANGE) });

export const QuestTwinkleView = () => {
    const libraryUrl = configReader(useConfigData()).configString('image.library.questing.url');
    const [ positions ] = useState(() => Array.from({ length: TWINKLE_COUNT }, randomPosition));
    // Every twinkle starts and changes its frame on a whole 100 ms.
    const [ step, setStep ] = useState(0);

    useEffect(() => {
        const start = Date.now();
        const timer = setInterval(() => {
            const elapsed = Date.now() - start;

            setStep(Math.floor(elapsed / FRAME_MS));

            if (elapsed >= ANIMATION_MS) clearInterval(timer);
        }, FRAME_MS / 2);

        return () => clearInterval(timer);
    }, []);

    const imageUrl = (image: number) => `${libraryUrl}ach_twinkle${image}.png`;

    return (
        <>
            {/* `TwinkleImages` fetches all six as it is made, so no frame waits for its image. */}
            <Box
                visible={false}
                layout={{ position: 'absolute' }}
            >
                {IMAGES.map(image => (
                    <ThemeImage
                        key={image}
                        src={imageUrl(image)}
                    />
                ))}
            </Box>
            {positions.map(({ x, y }, index) => {
                const image = FRAME_SEQUENCE[step - ((FIRST_TWINKLE_MS + (index * TWINKLE_DELAY_MS)) / FRAME_MS)];

                return image && (
                    <ThemeImage
                        key={index}
                        src={imageUrl(image)}
                        layout={{ position: 'absolute', left: x, top: y }}
                    />
                );
            })}
        </>
    );
};
