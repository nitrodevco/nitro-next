/**
 * The client's `<icon style="N">`: a rect of the theme's `icon-set-src` sheet (`themeIconFrame`).
 * The numbering is the skin's own, so a call site names the style the Flash layout names.
 *
 * This is the only icon component. What the client draws from an asset library (a `<static_bitmap
 * asset_uri="...">`, or a `<bitmap>` a class fills) is layout art, not an icon: draw it with a
 * `ThemeImage` of the asset's `LayoutImage`. The navigator's controls, the purse's buttons and the
 * friend list's row buttons are such bitmaps.
 *
 * A `layout` prop is always applied: `@pixi/layout` skips an object without one, leaving it at its
 * raw position.
 */
import { Container as PixiContainer } from 'pixi.js';
import { forwardRef } from 'react';

import { BoxLayout } from './Box';
import { ThemeImage } from './ThemeImage';
import { DynamicStyleRole, ThemeLayoutMeta } from './utils';
import { themeIconFrame } from './utils/themeRegistry';

export interface IconProps extends ThemeLayoutMeta {
    /** The `icon_set` template number (`<icon style="N">`). */
    variant: string | number;
    /** The element's `color` attribute - the icon set is drawn white and tinted per call site. */
    tintColor?: string;
    /** The Flash window `blend` - the icon's opacity. */
    alpha?: number;
    /** A `#icon` / `#bg` tag under a `dynamicStyle` host. */
    dynamicRole?: DynamicStyleRole;
    layout?: BoxLayout;
}

export const Icon = forwardRef<PixiContainer, IconProps>(({ variant, tintColor, alpha, dynamicRole, tooltip, layout }, ref) => {
    const frame = themeIconFrame(String(variant));

    if (!frame) return null;

    return (
        <ThemeImage
            ref={ref}
            textureKey="icon-set-src"
            frame={frame}
            tint={tintColor}
            alpha={alpha}
            dynamicRole={dynamicRole}
            tooltip={tooltip}
            layout={layout ?? {}}
        />
    );
});

Icon.displayName = 'Icon';
