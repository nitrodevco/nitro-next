import { useSyncExternalStore } from 'react';

import { ThemeImage } from '../../../ThemeImage';
import { TemplateElement } from '../../templateData';
import { TemplateRect } from '../../templateLayout';
import { flashBool } from '../templateValues';
import { TemplateViewContext } from '../templateViewContext';

/**
 * The separator image tiled along the widget (down it for `separator:vertical`), with every visible
 * child's rectangle cleared from it, so the line breaks where a label sits on it
 * (`SeparatorWidget`). Child rects are read as laid out, so the gap follows a caption.
 */
export const SeparatorFace = ({ element, rect, context }: { element: TemplateElement; rect: TemplateRect; context: TemplateViewContext }) => {
    const vertical = flashBool(element.vars['separator:vertical']);
    // As a string, so the snapshot is stable.
    const spans = useSyncExternalStore(context.store.subscribe, () => element.children
        .map((child) => {
            const state = context.store.get(child);
            const shown = state?.binding?.visible ?? !child.hidden;
            const childRect = state?.rect ?? child;

            if (!shown) return '';

            return vertical ? `${childRect.y}:${childRect.y + childRect.height}` : `${childRect.x}:${childRect.x + childRect.width}`;
        })
        .filter(Boolean)
        .join(','));
    const length = vertical ? rect.height : rect.width;
    const offset = Math.trunc((vertical ? rect.width : rect.height) / 2) - 1;
    const cleared = spans ? spans.split(',').map(span => span.split(':').map(Number) as [ number, number ]).sort((a, b) => a[0] - b[0]) : [];
    const segments: [ number, number ][] = [];
    let from = 0;

    for (const [ start, end ] of cleared) {
        if (start > from) segments.push([ from, Math.min(start, length) ]);

        from = Math.max(from, end);
    }

    if (from < length) segments.push([ from, length ]);

    const src = context.imageUrl?.(vertical ? 'habbo-window-manager-com-illumina_light_separator_vertical' : 'habbo-window-manager-com-illumina_light_separator_horizontal');

    if (!src) return null;

    return segments.map(([ start, end ]) => (
        <ThemeImage
            key={start}
            eventMode="none"
            src={src}
            bitmap={{ stretchedX: false, stretchedY: false, ...(vertical ? { wrapY: true } : { wrapX: true }) }}
            layout={vertical
                ? { position: 'absolute', left: offset, top: start, width: rect.width - offset, height: end - start }
                : { position: 'absolute', left: start, top: offset, width: end - start, height: rect.height - offset }}
        />
    ));
};
