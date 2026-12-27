import { Texture } from 'pixi.js';

import { getOrBuildTexture, usePixiEffectTexture } from '../hooks/usePixiTexture';
import { boxBlurAlpha } from '../utils/boxBlur';
import { parseCssHexColor } from '../utils/cssHexColor';
import { ThemeSliceEffect } from '../utils/themeSprites';
import { DropShadowConfig } from '../utils/ThemeVariant';
import { BackgroundLayerConfig } from './BackgroundLayer';
import { insetLayout } from './layerLayout';

/**
 * A layout's `<DropShadowFilter>`, baked: Pixi's filter re-renders its subject offscreen every
 * frame, the UI's largest GPU allocation for a window-sized frame.
 * - With the host's nine-slice skin (`layer` and `plain`), the skin's silhouette, blurred, offset
 *   and sliced the same way, so it follows the rounded corners.
 * - Without one (a region, a composite), the shadow of the box's rectangle.
 *
 * Attributes a layout leaves out take Flash's defaults (`WindowParser`): no offset, 45 degrees,
 * black, opaque, no blur. The blur is Flash's `quality = 1` box blur (utils/boxBlur.ts).
 */
export type ShadowLayerProps = DropShadowConfig & {
    /** The host's skin, when it has one - a nine-slice casts the shadow of its art. */
    layer?: BackgroundLayerConfig;
    /** The host's untintable pieces (`ThemeVariant.plain`), which are part of the same shape - see `skinShadowKeys`. */
    plain?: BackgroundLayerConfig;
};

const FLASH_DEFAULTS = { distance: 0, angle: 45, color: '#000000', alpha: 1, blur: 0 };

const parseColor = (color: string): [ number, number, number ] => {
    const value = parseCssHexColor(color);

    return [ (value >> 16) & 255, (value >> 8) & 255, value & 255 ];
};

const offsetOf = (distance: number, angle: number): { x: number; y: number } => {
    const radians = (angle * Math.PI) / 180;

    return { x: Math.round(Math.cos(radians) * distance), y: Math.round(Math.sin(radians) * distance) };
};

/** How far the blur reaches past an edge: half the window, and at least a pixel of transparent margin. */
const blurPad = (blur: number): number => Math.max(1, Math.ceil(blur / 2));

/**
 * A rectangle's shadow as a nine-slice: a blurred solid core on a padded canvas, so each `2 * pad`
 * corner holds the whole edge falloff and the 1px middle stretches. One per blur, colour and alpha.
 */
const rectShadowTexture = (blur: number, color: string, alpha: number): { texture: Texture; pad: number } | undefined => {
    const pad = blurPad(blur);
    const texture = getOrBuildTexture(`shadow:rect:${blur}|${color}|${alpha}`, () => {
        const core = (pad * 2) + 1;
        const size = core + (pad * 2);
        const canvas = document.createElement('canvas');

        canvas.width = size;
        canvas.height = size;

        const ctx = canvas.getContext('2d');

        if (!ctx) return undefined;

        const [ r, g, b ] = parseColor(color);
        const image = ctx.createImageData(size, size);

        for (let y = pad; y < pad + core; y++) {
            for (let x = pad; x < pad + core; x++) {
                const index = ((y * size) + x) * 4;

                image.data[index + 3] = Math.round(255 * alpha);
            }
        }

        for (let i = 0; i < image.data.length; i += 4) {
            image.data[i] = r;
            image.data[i + 1] = g;
            image.data[i + 2] = b;
        }

        boxBlurAlpha(image, blur, blur);
        ctx.putImageData(image, 0, 0);

        return canvas;
    });

    return texture ? { texture, pad } : undefined;
};

/**
 * The box grown by `pad` and shifted by the offset. The nine-slice must take this layout itself so
 * Yoga sizes it from the insets, not its texture (see `insetLayout`).
 */
const shadowBoxLayout = (x: number, y: number, pad: number) => insetLayout({ left: x - pad, top: y - pad, right: -x - pad, bottom: -y - pad });

interface ResolvedShadow {
    x: number;
    y: number;
    color: string;
    alpha: number;
    blur: number;
}

const resolve = ({ distance = FLASH_DEFAULTS.distance, angle = FLASH_DEFAULTS.angle, color = FLASH_DEFAULTS.color, alpha = FLASH_DEFAULTS.alpha, blur = FLASH_DEFAULTS.blur }: DropShadowConfig): ResolvedShadow => (
    { ...offsetOf(distance, angle), color, alpha, blur }
);

const skinEffect = ({ color, alpha, blur }: ResolvedShadow, pad: number): ThemeSliceEffect => ({ kind: 'shadow', color, alpha, blurX: blur, blurY: blur, pad });

type NineSliceSkin = Extract<BackgroundLayerConfig, { kind: 'nineSlice' }>;

/**
 * The sheets the silhouette is taken from. The ubuntu frames (`habbo_skin_frame_3`, `_7`) keep the
 * title bar in the colorizing sheet and the body, rounded bottom included, in the plain one, so both
 * are drawn together before blurring. A `plain` sliced differently is left out.
 */
const skinShadowKeys = (skin: NineSliceSkin, plain: BackgroundLayerConfig | undefined): string[] => (
    ((plain?.kind === 'nineSlice') && (plain.leftWidth === skin.leftWidth) && (plain.topHeight === skin.topHeight) && (plain.rightWidth === skin.rightWidth) && (plain.bottomHeight === skin.bottomHeight))
        ? [ skin.textureKey, plain.textureKey ]
        : [ skin.textureKey ]
);

const SkinShadow = ({ skin, plain, shadow }: { skin: NineSliceSkin; plain?: BackgroundLayerConfig; shadow: ResolvedShadow }) => {
    const pad = Math.ceil(shadow.blur / 2);
    const texture = usePixiEffectTexture(skinShadowKeys(skin, plain), skinEffect(shadow, pad));

    if (!texture) return null;

    return (
        <pixiNineSliceSprite
            texture={texture}
            leftWidth={skin.leftWidth + pad}
            topHeight={skin.topHeight + pad}
            rightWidth={skin.rightWidth + pad}
            bottomHeight={skin.bottomHeight + pad}
            eventMode="none"
            layout={shadowBoxLayout(shadow.x, shadow.y, pad)}
        />
    );
};

const RectShadow = ({ shadow }: { shadow: ResolvedShadow }) => {
    const baked = rectShadowTexture(shadow.blur, shadow.color, shadow.alpha);

    if (!baked) return null;

    const { texture, pad } = baked;

    return (
        <pixiNineSliceSprite
            texture={texture}
            leftWidth={pad * 2}
            topHeight={pad * 2}
            rightWidth={pad * 2}
            bottomHeight={pad * 2}
            eventMode="none"
            layout={shadowBoxLayout(shadow.x, shadow.y, pad)}
        />
    );
};

/** Render as the FIRST child of the box it shadows, so everything else draws over it. */
export const ShadowLayer = ({ layer, plain, ...config }: ShadowLayerProps) => {
    const shadow = resolve(config);

    if (layer?.kind === 'nineSlice') {
        return (
            <SkinShadow
                skin={layer}
                plain={plain}
                shadow={shadow}
            />
        );
    }

    return <RectShadow shadow={shadow} />;
};
