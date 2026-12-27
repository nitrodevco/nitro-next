/**
 * The reception's five widget slots (`DynamicLayoutManager`): slot 1 across the top, slots 2 and 4 in
 * the left column, 3 and 5 in the right.
 *
 * Laid out again whenever the window or a slot changes size. An empty slot gives up its height, the
 * slots of a row are made as tall as each other, and the gaps start at their largest and shrink, to 10
 * at the least, as room runs out. In a short window the bottom row is cut off at the list's end, as in
 * Flash.
 *
 * A slot whose type the port does not draw stays empty. A client module's widget takes its slot over.
 */
import { useCallback, useState } from 'react';

import { useClientModulesStore } from '#base/context/client-modules';
import { hotelViewColorableBindings, hotelViewCommonSettings, hotelViewPaneWidths, hotelViewProperty, hotelViewSlotWidget, isWideHotelViewSlot, PORTED_LANDING_VIEW_WIDGETS, useConfigData } from '#base/context/system';
import { useViewportSize } from '#base/hooks';
import { findTemplateChild, Template, TemplateItem, TemplateWindows } from '#base/theme';
import { configReader } from '#base/utils';
import { ClientModuleHotelViewWidgetView } from '#base/views/client-modules/ClientModuleHotelViewWidgetView';

import { HotelViewMeasuredSlot, HotelViewSlotSize } from './HotelViewMeasuredSlot';
import { HotelViewSlotWidget } from './HotelViewSlotWidget';
import { hotelViewTemplate } from './hotelViewTemplate';

/** `widgetlist_fromtop`'s size in the layout. */
const LIST_WIDTH = 925;
const LIST_HEIGHT = 767;
const LIST_MIN_HEIGHT = 360;
/** The reception layout's own size. */
const LAYOUT_WIDTH = 1172;
const LAYOUT_HEIGHT = 822;

/** The gaps under slot 1, between the rows and between the columns. */
const TOP_SPACING_MIN = 10;
const TOP_SPACING_MAX = 80;
const ROW_SPACING_MIN = 10;
const ROW_SPACING_MAX = 50;
const COLUMN_SPACING_MIN = 10;
const COLUMN_SPACING_MAX = 60;

const SLOTS = [ 1, 2, 3, 4, 5 ] as const;

export interface HotelViewWidgetGrid {
    /** Goes where the reception's placeholder is. */
    item: TemplateItem;
    /** Runs once the reception is built and sized to the desktop. */
    arrange: (windows: TemplateWindows) => void;
}

export const useHotelViewWidgetGrid = (templates: Readonly<Record<string, Template>> | undefined): HotelViewWidgetGrid | undefined => {
    const config = useConfigData();
    const { width, height } = useViewportSize();
    const moduleWidgets = useClientModulesStore(x => x.hotelViewWidgets);
    const [ sizes, setSizes ] = useState<Record<number, HotelViewSlotSize>>({});
    // Stable, so a slot reports its size when it changes rather than on every render of the grid.
    const onSize = useCallback((slot: number, size: HotelViewSlotSize) => setSizes(previous => (((previous[slot]?.width === size.width) && (previous[slot]?.height === size.height)) ? previous : { ...previous, [slot]: size })), []);
    const grid = hotelViewTemplate(templates, 'dynamic_widget_grid');
    const separatorTemplate = hotelViewTemplate(templates, 'dynamic_widget_grid_separator');

    if (!grid || !separatorTemplate) return undefined;

    const settings = hotelViewCommonSettings(config);
    const panes = hotelViewPaneWidths(config);
    const configString = (key: string) => hotelViewProperty(config, key);
    const { configBoolean } = configReader(config);
    const widgetType = (slot: number) => hotelViewSlotWidget(config, slot);
    const moduleWidget = (slot: number) => moduleWidgets.findLast(widget => widget.slot === slot);
    const occupied = (slot: number) => !!moduleWidget(slot) || PORTED_LANDING_VIEW_WIDGETS.has(widgetType(slot));
    const ignoreBottomRight = configBoolean('landing.view.dynamic.slot.5.ignore');
    const separator = (slot: number) => (configBoolean(`landing.view.dynamic.slot.${slot}.separator`) ? configString(`landing.view.dynamic.slot.${slot}.title`) : undefined);

    // The list shrinks by as much as the desktop is smaller than the layout.
    const listWidth = LIST_WIDTH - (LAYOUT_WIDTH - width);
    const listHeight = LIST_HEIGHT - (LAYOUT_HEIGHT - height);

    const slotWidget = (slot: number) => {
        const fromModule = moduleWidget(slot);

        if (fromModule) {
            return (
                <ClientModuleHotelViewWidgetView
                    widget={fromModule}
                    width={isWideHotelViewSlot(slot) ? panes.left : panes.right}
                />
            );
        }

        return (
            <HotelViewSlotWidget
                type={widgetType(slot)}
                slot={slot}
                code={null}
                settings={settings}
            />
        );
    };

    const slotBinding = (slot: number) => ({
        children: occupied(slot) && (
            <HotelViewMeasuredSlot
                slot={slot}
                onSize={onSize}
            >
                {slotWidget(slot)}
            </HotelViewMeasuredSlot>
        ),
    });

    /** The slot's list with a separator at its top. */
    const separatedRoot = (slot: 4 | 5, title: string | undefined) => {
        const slotElement = findTemplateChild(grid.elements, `widget_slot_${slot}`);

        if (!title || !slotElement) return { [`widget_slot_${slot}`]: slotBinding(slot) };

        return {
            [`widget_slot_${slot}_root`]: {
                items: [
                    { key: 'separator', from: separatorTemplate, bindings: hotelViewColorableBindings(settings, [ 'separator_title' ], { separator_title: { caption: `\${${title}}` } }) },
                    { key: `widget_slot_${slot}`, from: slotElement, bindings: { '': slotBinding(slot) } },
                ],
            },
        };
    };

    const item: TemplateItem = {
        key: 'dynamic_widget_grid',
        from: grid,
        bindings: {
            widget_slot_1: slotBinding(1),
            widget_slot_2: slotBinding(2),
            widget_slot_3: slotBinding(3),
            ...separatedRoot(4, separator(4)),
            ...separatedRoot(5, separator(5)),
        },
    };

    const arrange = ({ find }: TemplateWindows) => {
        const list = find('widgetlist_fromtop');
        const center = find('center_slots_container');
        const columns = find('widget_slots_center_scrollable');
        const left = find('widget_slots_center_left');
        const rightPane = find('widget_slots_right');
        const right = find('widget_slots_center_right');
        const slotWindow = (slot: number) => find(`widget_slot_${slot}`);

        if (!list || !center || !columns || !left || !rightPane || !right) return;

        left.setWidth(panes.left);
        left.maxWidth = panes.left;
        find('widget_slot_4_root')?.setWidth(panes.left);
        right.setWidth(panes.right);
        rightPane.setWidth(panes.right);
        rightPane.maxWidth = panes.right;
        find('widget_slot_5_root')?.setWidth(panes.right);
        columns.arrangeListItems();

        // Each slot takes its widget's size.
        for (const slot of SLOTS) {
            const size = sizes[slot];
            const window = slotWindow(slot);

            if (occupied(slot) && size && window) window.setRectangle(window.x, window.y, size.width, size.height);
        }

        const height = Math.max(LIST_MIN_HEIGHT, Math.min(listHeight, LIST_HEIGHT));

        list.setHeight(height);
        list.setWidth(Math.min(listWidth, LIST_WIDTH));

        // An empty slot 1 takes no height, any other empty slot one pixel.
        for (const slot of SLOTS) {
            if (!occupied(slot)) slotWindow(slot)?.setHeight((slot === 1) ? 0 : 1);
        }

        // A row's slots are as tall as each other, an occupied one as wide as its pane.
        const alignRow = (first: number, second: number, alignHeights: boolean) => {
            const a = slotWindow(first);
            const b = slotWindow(second);

            if (!a || !b || (!occupied(first) && !occupied(second))) return;

            if (alignHeights) {
                const rowHeight = Math.max(a.height, b.height);

                a.setHeight(rowHeight);
                b.setHeight(rowHeight);
            }

            if (occupied(first)) a.setWidth(panes.left);
            if (occupied(second)) b.setWidth(panes.right);
        };

        alignRow(2, 3, !ignoreBottomRight);
        alignRow(4, 5, true);

        columns.setSpacing(COLUMN_SPACING_MAX);
        left.setSpacing(ROW_SPACING_MAX);
        right.setSpacing(ROW_SPACING_MAX);
        list.setSpacing(TOP_SPACING_MAX);

        // The gap under slot 1 goes to its least, and the rows' gap shrinks by however far the
        // content overflows.
        const top = slotWindow(1);
        const contentHeight = (top?.height ?? 0) + TOP_SPACING_MAX + center.height;
        const overflow = (contentHeight - list.height) + ROW_SPACING_MIN + TOP_SPACING_MIN;
        const rowSpacing = (overflow <= 0) ? ROW_SPACING_MAX : (overflow < (ROW_SPACING_MAX - ROW_SPACING_MIN)) ? (ROW_SPACING_MAX - overflow) : ROW_SPACING_MIN;

        list.setSpacing(TOP_SPACING_MIN);
        left.setSpacing(rowSpacing);
        right.setSpacing(rowSpacing);

        const columnsHeight = Math.max(left.height, right.height);

        columns.setHeight(columnsHeight);
        center.setHeight(columnsHeight);

        // The columns' gap shrinks by however much narrower the list is.
        const narrowedBy = LIST_WIDTH - list.width;

        columns.setSpacing((narrowedBy > (COLUMN_SPACING_MAX - COLUMN_SPACING_MIN)) ? COLUMN_SPACING_MIN : Math.min(COLUMN_SPACING_MAX, COLUMN_SPACING_MAX - narrowedBy));

        // Flash's list passes its content's changes on to its own height, which the next resize gives
        // back. This layout is built afresh each time, so it is given back here.
        list.setHeight(height);
    };

    return { item, arrange };
};
