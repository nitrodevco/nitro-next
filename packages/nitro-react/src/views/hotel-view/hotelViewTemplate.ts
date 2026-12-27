import type { HotelViewGenericLayoutEntry } from '#base/context/system';
import { Template, TemplateWindows } from '#base/theme';

/** The library the reception's layouts are in. */
export const HOTEL_VIEW_LIBRARY = 'habbo-friend-bar-com';

export const hotelViewTemplateId = (name: string) => `${HOTEL_VIEW_LIBRARY}/${name}_xml`;

/** `undefined` until the library's templates are loaded. */
export const hotelViewTemplate = (templates: Readonly<Record<string, Template>> | undefined, name: string): Template | undefined => templates?.[hotelViewTemplateId(name)];

/** Between the two windows. */
const GAP = 5;

/** `second` starts just past `first` and keeps its right edge. */
export const positionAfterAndStretch = ({ find }: TemplateWindows, first: string, second: string) => {
    const a = find(first);
    const b = find(second);

    if (!a || !b) return;

    const x = a.x + a.width + GAP;

    b.setRectangle(x, b.y, b.width + (b.x - x), b.height);
};

const layoutInt = (value: string) => parseInt(value, 10) | 0;

/** The last bitmap the layout names, if any. */
export const hotelViewLayoutBitmap = (layout: readonly HotelViewGenericLayoutEntry[]) => layout.reduce((uri, entry) => ((entry.key === 'bitmap.uri') ? entry.value : uri), '');

/**
 * Applies a widget's `layout` variable (`GenericWidget.configureLayout`): the content column at 230 in
 * a wide slot and the widget as wide as its pane, then the entries in order.
 */
export const configureHotelViewLayout = ({ find, root }: TemplateWindows, layout: readonly HotelViewGenericLayoutEntry[], wide: boolean, paneWidth: number) => {
    const widget = root();
    const bitmap = find('bitmap');
    const content = find('content_container');

    content?.setX(wide ? 230 : 0);
    widget?.setWidth(paneWidth);

    for (const { key, value } of layout) {
        switch (key) {
            case 'bitmap.width': bitmap?.setWidth(layoutInt(value)); break;
            case 'bitmap.height': bitmap?.setHeight(layoutInt(value)); break;
            case 'bitmap.x': bitmap?.setX(layoutInt(value)); break;
            case 'bitmap.y': bitmap?.setY(layoutInt(value)); break;
            case 'content.x': content?.setX(layoutInt(value)); break;
            case 'content.y': content?.setY(layoutInt(value)); break;
            case 'content.width': content?.setWidth(layoutInt(value)); break;
            case 'container.height': if (widget) widget.setHeight(Math.max(layoutInt(value), widget.height)); break;
        }
    }
};
