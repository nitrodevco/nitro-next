import { useEffect } from 'react';

import { CatalogPage, CatalogWidgetEventListener, CatalogWidgetEventType } from '#base/context/catalog';
import { useLatest } from '#base/theme';

/**
 * Subscribes to one widget event of the page for as long as the widget is mounted. The handler lives
 * in a ref, so callers need not memoise it.
 *
 * Call it at the top of the widget, before any early return: the subscription is made in a mount
 * effect, and React runs sibling effects in tree order, which keeps Flash's widget initialisation
 * order. Each widget hears what the widgets after it dispatch while they initialise, and
 * `CatalogPageView` dispatches `WIDGETS_INITIALIZED` after all of them.
 */
export const useCatalogWidgetEvent = <T extends CatalogWidgetEventType>(page: CatalogPage, type: T, handler: CatalogWidgetEventListener<T>) => {
    const handlerRef = useLatest(handler);

    useEffect(() => page.events.addEventListener(type, event => handlerRef.current(event)), [ page, type ]);
};
