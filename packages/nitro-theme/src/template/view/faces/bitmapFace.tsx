import { ReactNode } from 'react';

import { BoxLayout } from '../../../Box';
import { FlashBitmapVars, flashBlendMode } from '../../../utils';
import { TemplateBinding } from '../../templateBindings';
import { TemplateElement, TemplateValue } from '../../templateData';
import { FILL } from '../templateRects';
import { dynamicRoleOf, flashBlendTag, flashBool, flashString, flashUint, tintOf } from '../templateValues';
import { Flow, TemplateViewContext } from '../templateViewContext';
import { TemplateBitmap } from './TemplateBitmap';
import { TemplateFace } from './TemplateFace';

export const BITMAP_TAGS = new Set([ 'bitmap', 'static_bitmap', 'bitmap_fill' ]);

/** The flag a bitmap var turns from its default, as `FlashBitmapVars` takes it. */
export const bitmapVars = (vars: Record<string, TemplateValue>): FlashBitmapVars => {
    const bitmap: Record<string, unknown> = {};
    const flag = (key: string, field: string, fallback: boolean) => {
        if (vars[key] !== undefined && flashBool(vars[key]) !== fallback) bitmap[field] = !fallback;
    };
    const number = (key: string, field: string, fallback: number) => {
        if (vars[key] !== undefined && Number.isFinite(Number(vars[key])) && Number(vars[key]) !== fallback) bitmap[field] = Number(vars[key]);
    };

    flag('stretched_x', 'stretchedX', true);
    flag('stretched_y', 'stretchedY', true);
    number('zoom_x', 'zoomX', 1);
    number('zoom_y', 'zoomY', 1);
    flag('wrap_x', 'wrapX', false);
    flag('wrap_y', 'wrapY', false);
    flag('flip_x', 'flipX', false);
    flag('flip_y', 'flipY', false);
    number('rotation', 'rotation', 0);

    // A `bitmap_fill` window's `fill_mode`: its bitmap at its own size, over and over.
    if (vars.fill_mode === 'tile') Object.assign(bitmap, { stretchedX: false, stretchedY: false, wrapX: true, wrapY: true });

    flag('fit_size_to_contents', 'fitSizeToContents', false);

    const etching = flashUint(vars.etching_color);

    if (etching) bitmap.etchingColor = etching;
    if (flashString(vars.pivot_point)) bitmap.pivot = vars.pivot_point;

    return bitmap;
};

/**
 * The asset the code sets, else the layout's. A `${key}` in the name is the client's to fill; any
 * other `$` is an embedded asset's hashed name, which no bundle carries.
 */
export const bitmapSourceOf = (element: TemplateElement, binding: TemplateBinding | undefined, imageUrl: ((asset: string) => string) | undefined): string | undefined => {
    const name = binding?.asset ?? (flashString(element.vars.asset_uri) || flashString(element.vars.bitmap_asset_name));

    return (name && !/\$(?!\{)/.test(name) && imageUrl) ? imageUrl(name) : undefined;
};

export const bitmapFaceOf = (element: TemplateElement, context: TemplateViewContext, binding: TemplateBinding | undefined, layout: BoxLayout, alpha?: number): ReactNode => {
    const src = bitmapSourceOf(element, binding, context.imageUrl);

    if (!src) return null;

    return (
        <TemplateBitmap
            src={src}
            previous={bitmapSourceOf(element, undefined, context.imageUrl)}
            // The bitmap is multiplied by the window's `color`, the layout's or the code's; white
            // leaves it as is.
            tint={tintOf(element, binding)}
            frame={binding?.frame}
            bitmap={{
                ...bitmapVars(element.vars),
                ...(binding?.pivot !== undefined && { pivot: binding.pivot }),
                ...(binding?.rotation !== undefined && { rotation: binding.rotation }),
                ...(binding?.zoom !== undefined && { zoomX: binding.zoom, zoomY: binding.zoom }),
            }}
            // The layout's `greyscale` var or the code's.
            greyscale={binding?.greyscale ?? flashBool(element.vars.greyscale)}
            dynamicRole={dynamicRoleOf(element)}
            alpha={alpha}
            layout={layout}
        />
    );
};

/**
 * A bitmap drawn as its image alone, with no box: no children or code additions, no clip, no
 * `BLEND_<mode>` tag (a box blends the face), no `#icon` / `#bg` dynamic style (its nudge moves the
 * image in the box) and not in a list's flow (the box holds its place while loading). The box was
 * never hit and its alpha multiplies the same, so drawing, presses and order are unchanged, with one
 * display object less per bitmap.
 */
export const drawsAsBareBitmap = (element: TemplateElement, binding: TemplateBinding | undefined, flow: Flow | undefined, clipped: boolean): boolean => BITMAP_TAGS.has(element.tag)
    && !flow
    && !clipped
    && (element.children.length === 0)
    && !binding?.children
    && !flashBlendMode(flashBlendTag(element))
    && !dynamicRoleOf(element);

const bitmapFace: TemplateFace = ({ element, rect, context, binding }) => bitmapFaceOf(element, context, binding, { ...FILL, width: rect.width, height: rect.height });

/** The bitmap windows. */
export const BITMAP_FACES: Readonly<Record<string, TemplateFace>> = {
    bitmap: bitmapFace,
    static_bitmap: bitmapFace,
    bitmap_fill: bitmapFace,
};
