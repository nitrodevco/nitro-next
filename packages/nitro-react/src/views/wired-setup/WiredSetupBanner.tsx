/**
 * The banner behind the title and header of the illumina frames (`wired_banner` in the frame
 * skins). It is as tall as the header plus the frame's top margin and one `sectionSpacing`, and
 * clips what falls outside it.
 */
import { ReactNode } from 'react';

import { Box, LayoutImage, Region, ThemeImage } from '#base/theme';
import { WiredStyleBannerBitmap, WiredStyleBannerTemplate } from '#base/wired';

const BITMAP_WIDTH = 240;
const BITMAP_HEIGHT = 160;
const RIGHT_BITMAP_TOP = -19;

export interface WiredSetupBannerProps {
    banner: WiredStyleBannerTemplate;
    width: number;
    height: number;
    /** Over the banner, such as the holidays' picture. */
    children?: ReactNode;
}

const BannerBitmap = ({ bitmap, left, top }: { bitmap: WiredStyleBannerBitmap; left: number; top: number }) => (
    <ThemeImage
        src={LayoutImage(`habbo-window-manager-com/${bitmap.asset}.png`)}
        bitmap={{ stretchedX: false, stretchedY: false }}
        alpha={bitmap.alpha}
        layout={{ position: 'absolute', left, top, width: BITMAP_WIDTH, height: BITMAP_HEIGHT }}
    />
);

export const WiredSetupBanner = ({ banner, width, height, children }: WiredSetupBannerProps) => {
    const { color, topColor, alpha } = banner.fill;
    const left = (
        <BannerBitmap
            bitmap={banner.left}
            left={0}
            top={0}
        />
    );

    return (
        <Box layout={{ position: 'absolute', left: 1, top: 1, width, height, overflow: 'hidden' }}>
            {banner.fillOverLeft && left}
            <Region
                backgroundColor={topColor}
                alpha={alpha}
                layout={{ position: 'absolute', left: 3, top: 0, right: 3, height: 1 }}
            />
            <Region
                backgroundColor={topColor}
                alpha={alpha}
                layout={{ position: 'absolute', left: 1, top: 1, right: 1, height: 2 }}
            />
            <Region
                backgroundColor={color}
                alpha={alpha}
                layout={{ position: 'absolute', left: 0, top: 3, right: 0, bottom: 0 }}
            />
            {!banner.fillOverLeft && left}
            <BannerBitmap
                bitmap={banner.right}
                left={width - BITMAP_WIDTH}
                top={RIGHT_BITMAP_TOP}
            />
            {children}
        </Box>
    );
};
