import { BoxLayout } from '../../Box';
import { Template, TemplateElement } from '../templateData';
import { TemplateRect } from '../templateLayout';
import { Flow } from './templateViewContext';

/** The box an element's own face fills: the whole of its rect. */
export const FILL: BoxLayout = { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' };

/**
 * `FILL` for a caption-sized button: the window model's rect over the variant's size. That size is
 * the window layout's, which Flash gives only a window made without a rect (`messenger`'s
 * `report_button`, `height_max` 20).
 */
export const BUTTON_FILL: BoxLayout = { ...FILL, minWidth: 0, minHeight: 0 };

/** An item of a list keeps its own size in the flow and only its cross-axis coordinate. */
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
 * Where a window layout's part ends up when the window is resized to `rect`, by its
 * `relative_*_scale` params: stretched keeps its far-edge inset, moved its distance, centred its
 * centre, fixed stays.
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
