import type { TemplateElement } from '../templateData';
import { int } from './layoutValues';
import type { TemplateLayoutInput } from './templateLayoutTypes';

/**
 * A text window's margins (`TextLabelController.margins`, `TextController`'s): its `margins` map
 * (`setTextMarginMap`) and its `margin_left` / `_top` / `_right` / `_bottom` properties, each side
 * as `int(...)`.
 */
export const templateTextMargins = (element: TemplateElement): { left: number; top: number; right: number; bottom: number } => {
    const margins = element.vars.margins;
    const side = (key: 'left' | 'top' | 'right' | 'bottom') => {
        const own = element.vars[`margin_${key}`];

        if (own !== undefined) return int(Number(own) || 0);

        return (margins && typeof margins === 'object' && !Array.isArray(margins)) ? int(Number(margins[key]) || 0) : 0;
    };

    return { left: side('left'), top: side('top'), right: side('right'), bottom: side('bottom') };
};

export const marginsOf = (element: TemplateElement) => {
    const { left, top, right, bottom } = templateTextMargins(element);

    return { horizontal: left + right, vertical: top + bottom };
};

/** A text's width as its field lays it out: `textWidth`, or the field less its two 2px gutters. */
export const measuredTextWidth = (element: TemplateElement | undefined, caption: string, input: TemplateLayoutInput | undefined, wrapWidth: number | undefined, fontSize?: number): number => {
    const field = element && input && caption ? input.measure(element, caption, wrapWidth, fontSize) : undefined;

    return field ? (field.textWidth ?? Math.max(0, field.width - 4)) : 0;
};

/** A text's height as its field lays it out: `textHeight`, or the field less its two 2px gutters. */
export const measuredTextHeight = (element: TemplateElement | undefined, caption: string, input: TemplateLayoutInput | undefined, wrapWidth: number | undefined, fontSize?: number): number => {
    const field = element && input && caption ? input.measure(element, caption, wrapWidth, fontSize) : undefined;

    return field ? (field.textHeight ?? Math.max(0, field.height - 4)) : 0;
};
