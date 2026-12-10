import { ReactNode, useCallback, useRef, useState, useSyncExternalStore } from 'react';

import { Box } from '../../Box';
import { ScrollArea } from '../../ScrollArea';
import { TemplateBinding } from '../templateBindings';
import { TemplateElement } from '../templateData';
import { TemplateRect, TemplateScroll } from '../templateLayout';
import { rectOf } from './templateRects';
import { Flow, TemplateViewContext } from './templateViewContext';

/**
 * A scrollable list or grid, with only the items in view and a quarter of a viewport past it built: the
 * layout places every item (the content keeps their extent, the scrollbar its range), so one not built moves
 * nothing, and a long list - a catalogue page's offers, a category's pages - costs what shows, not
 * all of it, each time it opens. Flash builds every item and loads their pictures a few at a time
 * (`ItemGridCatalogWidget.loadItemGridGraphics`); here an item's picture loads once it is built.
 */
export const ScrolledList = ({ element, context, rect, scroll, flow, alpha, binding, face, itemsIn }: {
    element: TemplateElement;
    context: TemplateViewContext;
    rect: TemplateRect;
    scroll: TemplateScroll;
    flow?: Flow;
    alpha: number;
    binding?: TemplateBinding;
    face: ReactNode;
    itemsIn: (inView: (child: TemplateElement) => boolean) => ReactNode;
}) => {
    const { viewport, scrollbar, content } = scroll;
    // A quarter of a viewport past each edge, in steps of a quarter, so the items built change only as
    // one comes within reach: what shows is always built (the scroll is told before the frame draws).
    const step = Math.max(1, Math.floor(viewport.height / 4));
    const reach = step;
    const [ band, setBand ] = useState(0);
    // The scroll area reports its offset on mount too: `onScroll` hears only a move from the last one.
    const lastOffset = useRef<number | undefined>(undefined);
    const onScroll = binding?.onScroll;
    const onScrollChange = useCallback((offset: number) => {
        setBand(Math.floor(offset / step));

        if ((lastOffset.current !== undefined) && (lastOffset.current !== offset)) onScroll?.();

        lastOffset.current = offset;
    }, [ step, onScroll ]);
    const top = band * step;
    const inView = (child: TemplateElement) => {
        const at = context.store.get(child)?.rect ?? child;

        return ((at.y + at.height) > (top - reach)) && (at.y < (top + viewport.height + reach));
    };
    // Which items are within reach, again whenever the layout moves one.
    useSyncExternalStore(context.store.subscribe, () => element.children.reduce((key, child) => key + (inView(child) ? '1' : '0'), ''));

    return (
        <Box
            pointerTransparent
            layout={rectOf(rect, flow)}
            alpha={alpha}
        >
            {face}
            <ScrollArea
                orientation="vertical"
                variant={scrollbar?.style}
                hideDisabledScrollbar={binding?.autoHideScrollBar ?? true}
                scrollV={binding?.scrollV}
                scrollEndKey={binding?.scrollEndKey}
                scrollResetKey={binding?.scrollResetKey}
                onReachStart={binding?.onReachStart}
                onScrollChange={onScrollChange}
                layout={{ position: 'absolute', left: 0, top: 0, width: rect.width, height: rect.height, gap: 0 }}
                viewportLayout={{ position: 'absolute', left: viewport.x, top: viewport.y, width: viewport.width, height: viewport.height }}
                scrollbarLayout={scrollbar
                    ? { position: 'absolute', left: scrollbar.x, top: scrollbar.y, width: scrollbar.width, height: scrollbar.height }
                    : { position: 'absolute', left: rect.width, top: 0, width: 0, height: rect.height }}
                contentLayout={{ position: 'relative', width: content.width, height: content.height }}
            >
                {itemsIn(inView)}
            </ScrollArea>
        </Box>
    );
};
