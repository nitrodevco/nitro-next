import { BoxLayout } from '../../Box';
import { Template, TemplateElement } from '../templateData';
import { TemplateRect } from '../templateLayout';
import { Flow } from './templateViewContext';

/** The box an element's own face fills: the whole of its rect. */
export const FILL: BoxLayout = { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' };

/**
 * `FILL` for a caption-sized button: the rect the window model gives it, over its variant's size. That
 * size is the skin's window layout - a style 102 button's 28 x 28 - which Flash gives only a window
 * made without a rect; it draws a skin at its window's size, as a 25 high button in a list of them
 * (`new_moderation_tool`'s `main_view`) or one its layout caps (`messenger`'s `report_button`,
 * `height_max` 20).
 */
export const BUTTON_FILL: BoxLayout = { ...FILL, minWidth: 0, minHeight: 0 };

/**
 * An element's box in its parent: at its rect - or, an item of a list, in the list's flow at its own
 * size, only its cross-axis coordinate kept (`ItemListController.updateScrollAreaRegion` sets the other).
 */
export const rectOf = (rect: TemplateRect, flow?: Flow): BoxLayout => (flow
    ? {
            position: 'relative',
            width: rect.width,
            height: rect.height,
            flexShrink: 0,
            ...(!flow.wrap && flow.direction === 'column' && rect.x ? { marginLeft: rect.x } : {}),
            ...(!flow.wrap && flow.direction === 'row' && rect.y ? { marginTop: rect.y } : {}),
        }
    : { position: 'absolute', left: rect.x, top: rect.y, width: rect.width, height: rect.height });

/**
 * Where a part of a window layout ends up once the window built from it is resized from the layout's
 * size to `rect`: by its `relative_*_scale` params, a stretched side keeping its inset from the far
 * edge, a moved one its distance, a centred one its centre, a fixed one where it is.
 */
export const skinPartRect = (part: TemplateElement, skin: Template, rect: TemplateRect): TemplateRect => {
    const axis = (scale: string | undefined, position: number, size: number, from: number, to: number) => {
        const delta = to - from;

        switch (scale) {
            case 'stretch': return [ position, size + delta ];
            case 'move': return [ position + delta, size ];
            case 'center': return [ Math.trunc(position + (delta / 2)), size ];
            default: return [ position, size ];
        }
    };
    const [ x, width ] = axis(part.params?.scale?.[0], part.x, part.width, skin.width, rect.width);
    const [ y, height ] = axis(part.params?.scale?.[1], part.y, part.height, skin.height, rect.height);

    return { x, y, width, height };
};
