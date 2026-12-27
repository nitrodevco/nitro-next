/**
 * The banner behind the title and header of the illumina frame (`wired_banner` in
 * `illumina_light_frame_wired`, style 102). It is as tall as the header plus the frame's top margin
 * and one `sectionSpacing`, and clips what falls outside it.
 */
import { Box, LayoutImage, Region, ThemeImage } from '#base/theme';

/** Both banner bitmaps are 240x160 windows (`banner_left`'s art is 114 wide, drawn at its top left). */
const BANNER_BITMAP_WIDTH = 240;
const BANNER_BITMAP_HEIGHT = 160;

export interface WiredSetupBannerProps {
    width: number;
    height: number;
}

export const WiredSetupBanner = ({ width, height }: WiredSetupBannerProps) => (
    <Box layout={{ position: 'absolute', left: 1, top: 1, width, height, overflow: 'hidden' }}>
        <ThemeImage
            src={LayoutImage('habbo-window-manager-com/illumina_wired_bg_left.png')}
            bitmap={{ stretchedX: false, stretchedY: false }}
            alpha={0.1}
            layout={{ position: 'absolute', left: 0, top: 0, width: BANNER_BITMAP_WIDTH, height: BANNER_BITMAP_HEIGHT }}
        />
        <Region
            backgroundColor="#000000"
            alpha={0.1}
            layout={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
        />
        <ThemeImage
            src={LayoutImage('habbo-window-manager-com/illumina_wired_bg_right.png')}
            bitmap={{ stretchedX: false, stretchedY: false }}
            alpha={0.12}
            layout={{ position: 'absolute', left: width - BANNER_BITMAP_WIDTH, top: -19, width: BANNER_BITMAP_WIDTH, height: BANNER_BITMAP_HEIGHT }}
        />
    </Box>
);
