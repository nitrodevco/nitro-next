import { Filter } from 'pixi.js';
import { useEffect, useRef } from 'react';

import { BoxLayout, FlashBitmap, FlashBitmapProps, useTextureFromUrl } from '#base/theme';

import { useBadgeGlow } from './useBadgeGlow';

const NO_FILTERS: Filter[] = [];

/**
 * The badge widgets of `user_view` and `new_extended_profile` draw unstretched and centred, so a
 * badge larger than the 42x42 widget is cropped, never shrunk.
 */
const BADGE_IMAGE_VARS: FlashBitmapProps['vars'] = { stretchedX: false, stretchedY: false, pivot: 'center' };

export interface BadgeGlowImageProps {
    url: string | undefined;
    /** -1 (the default) for a badge that never glows. */
    glowColor?: number;
    /** Each new value plays the glow once, for a badge with a glow colour. Undefined plays nothing. */
    glowSignal?: string | number;
    layout?: BoxLayout;
}

/**
 * A badge at its own size, centred and cropped to the widget's box, with its glow. Setting the glow
 * colour to -1 clears a glow under way.
 */
export const BadgeGlowImage = ({ url, glowColor = -1, glowSignal, layout }: BadgeGlowImageProps) => {
    const texture = useTextureFromUrl(url);
    const { filters, playGlow, clearGlow } = useBadgeGlow(url, !!texture);
    const playedSignal = useRef<string | number | undefined>(undefined);

    useEffect(() => {
        if (glowColor < 0) {
            clearGlow();

            return;
        }

        if ((glowSignal === undefined) || (glowSignal === playedSignal.current)) return;

        playedSignal.current = glowSignal;

        if (url) playGlow(glowColor);
    }, [ url, glowColor, glowSignal, playGlow, clearGlow ]);

    if (!texture) return null;

    return (
        <pixiContainer
            filters={filters ?? NO_FILTERS}
            eventMode="none"
            layout={{ width: '100%', height: '100%', ...layout }}
        >
            <FlashBitmap
                texture={texture}
                vars={BADGE_IMAGE_VARS}
                eventMode="none"
                layout={{ width: '100%', height: '100%' }}
            />
        </pixiContainer>
    );
};
