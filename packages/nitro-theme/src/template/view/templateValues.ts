import { toCssHexColor } from '../../utils';
import { localizeCaption } from '../localizeCaption';
import { TemplateBinding } from '../templateBindings';
import { TemplateElement, TemplateValue } from '../templateData';
import { TemplateViewContext } from './templateViewContext';

/**
 * A Flash colour as `#rrggbb` and its alpha: a converted `0xAARRGGBB` number, or the attribute's text
 * (`0xAARRGGBB`, `0xRRGGBB`).
 */
export const flashColor = (value: TemplateValue | undefined): { hex: string; alpha: number } | undefined => {
    if (typeof value === 'number') return { hex: toCssHexColor(value), alpha: (value >>> 24) / 255 };
    if (typeof value !== 'string') return undefined;

    const digits = value.replace(/^0x/i, '').replace(/^#/, '');

    if (!digits || !/^[0-9a-f]{1,8}$/i.test(digits)) return undefined;

    const padded = digits.padStart(digits.length > 6 ? 8 : 6, '0');
    const alpha = padded.length === 8 ? Number.parseInt(padded.slice(0, 2), 16) / 255 : 1;

    return { hex: `#${padded.slice(-6).toLowerCase()}`, alpha };
};

/** A colour as the `0xAARRGGBB` number Flash's `uint(...)` makes of it. */
export const flashUint = (value: TemplateValue | undefined): number | undefined => {
    if (typeof value === 'number') return value >>> 0;
    if (typeof value !== 'string' || !/^0x[0-9a-f]+$/i.test(value)) return undefined;

    return Number(BigInt.asUintN(32, BigInt(value)));
};

/** A layout variable Flash reads as a `Boolean`: converted, or the XML's text of it (`true`, `1`). */
export const flashBool = (value: TemplateValue | undefined) => value === true || value === 'true' || value === '1';

export const flashString = (value: TemplateValue | undefined) => (typeof value === 'string' ? value : undefined);

/** The Flash blend mode a window's `BLEND_<mode>` tag names (`WindowRendererItem.render`: the last such tag, lower-cased). */
export const flashBlendTag = (element: TemplateElement): string | undefined => element.tags?.findLast(each => each.startsWith('BLEND_'))?.slice(6).toLowerCase();

/** A tint: a colour that changes anything (white, and none, leave a skin as it is). */
export const tintOf = (element: TemplateElement, binding?: TemplateBinding) => {
    const color = flashColor(binding?.color ?? element.color);

    return color && color.hex !== '#ffffff' ? color.hex : undefined;
};

/** A `#icon` / `#bg` tag: the part of its `dynamicStyle` host's look it takes. */
export const dynamicRoleOf = (element: TemplateElement) => (element.tags?.includes('#icon') ? 'icon' : element.tags?.includes('#bg') ? 'bg' : undefined);

/** Its caption: the binding's over the layout's. */
export const captionOf = (element: TemplateElement, context: TemplateViewContext, binding: TemplateBinding | undefined) => binding?.htmlText ?? localizeCaption(binding?.caption ?? element.caption, context.resolveText);

/** Its tooltip: the binding's over the layout's `tool_tip_caption`. */
export const tooltipOf = (element: TemplateElement, context: TemplateViewContext, binding: TemplateBinding | undefined) => {
    const tooltip = binding?.tooltip ?? flashString(element.vars.tool_tip_caption);

    return tooltip ? context.resolveText(tooltip) : undefined;
};
