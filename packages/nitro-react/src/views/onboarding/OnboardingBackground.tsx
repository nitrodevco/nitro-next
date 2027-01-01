import { Gradient, LayoutImage, Region, toCssHexColor, useTextureFromUrl } from '#base/theme';

/** The gradient's colours. */
const TOP_COLOR = 0x0c5a7f;
const BOTTOM_COLOR = 0x0c3a65;

/**
 * The full-screen flows' background: a vertical gradient, one colour down to a quarter of the height
 * and blending to the other at half of it, with `hitchTile` tiled over everything.
 */
export const OnboardingBackground = ({ width, height }: { width: number; height: number }) => {
    const tiles = useTextureFromUrl(LayoutImage('habbo-friend-bar-com/hitchTile.png'));
    const quarter = Math.round(height / 4);
    const half = Math.round(height / 2);

    return (
        <>
            <Region
                backgroundColor={toCssHexColor(TOP_COLOR)}
                layout={{ position: 'absolute', left: 0, top: 0, width, height: quarter }}
            />
            <Gradient
                color1={0xff000000 | TOP_COLOR}
                color2={0xff000000 | BOTTOM_COLOR}
                direction="down"
                layout={{ position: 'absolute', left: 0, top: quarter, width, height: half - quarter }}
            />
            <Region
                backgroundColor={toCssHexColor(BOTTOM_COLOR)}
                layout={{ position: 'absolute', left: 0, top: half, width, height: height - half }}
            />
            {tiles && (
                <pixiTilingSprite
                    texture={tiles}
                    eventMode="none"
                    layout={{ position: 'absolute', left: 0, top: 0, width, height }}
                />
            )}
        </>
    );
};
