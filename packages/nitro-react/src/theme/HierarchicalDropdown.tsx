/**
 * The window manager's drop-down with sub menus (layout `hierarchical_dropdown`), from Habbo's
 * JavaScript client.
 *
 * - Closed, `selection_label` names the picked option with its branches (`Ranch > Corn`). A click
 *   toggles the first column.
 * - A column clones `column_template` on the desktop, with a `row_template` per option: rows shaded
 *   in turn, the picked one blue, the last one the pointer was on grey, a branch with an arrow. It
 *   scrolls past 300px.
 * - The pointer on a branch opens its column beside the row and closes any other; on another row it
 *   closes those past its own column. A row keeps its hover while the pointer is in its sub menu,
 *   and scrolling its column drops it, sub menu and all.
 * - A press outside the drop-down and its columns, Escape or a resized desktop closes it.
 *
 * `colors` dresses it for a wired dialog's theme, over the layout's own.
 *
 * Controlled: `value` is the picked option's, `onSelect` gets each pick's. The columns open with the
 * options of that moment.
 */
import { GetRenderer } from '@nitrodevco/nitro-renderer';
import { Box, ClientPointToStage, findLayoutChildByName, findTemplateChild, FloatingPopup, GetDesktopSize, getGlobalRect, getLayoutListItems, LayoutWindow, parseCssHexColor, Template, TemplateItem, TemplateWindows, useLatest, useLayoutSize } from '@nitrodevco/nitro-theme';
import { Container, FederatedPointerEvent } from 'pixi.js';
import { useEffect, useState } from 'react';

import { COLUMN_BORDER, hierarchicalCaption, HierarchicalOption, HierarchicalRect, placeHierarchicalBranch, placeHierarchicalRoot } from '#base/utils';

import { TemplateWindow } from './TemplateWindow';
import { useTemplate } from './useTemplate';

const TEMPLATE = 'habbo-window-manager-com/hierarchical_dropdown_xml';
const COLUMN = 'column_template';
const ROW = 'row_template';

/** The colours of a themed drop-down. Each is a CSS colour; the variants are window style ids. */
export interface HierarchicalDropdownColors {
    borderVariant: string;
    borderColor: string;
    scrollbarVariant: string;
    textColor: string;
    arrowColor: string;
    rowHoveredColor: string;
    rowSelectedColor: string;
    /** In turn, from the first row on. */
    rowColors: readonly [ string, string ];
}

const ROW_HOVERED_COLOR = 0xFFE0E0E0;
const ROW_SELECTED_COLOR = 0xFFB8E2FC;
const ROW_COLORS = [ 0xFFEFEFEF, 0xFFFAFAFA ];
/** What a row keeps free of its label, and its arrow's distance from the right edge. */
const ROW_LABEL_SPACE = 30;
const ROW_ARROW_RIGHT = 16;

interface OpenColumn {
    /** The rows hovered on the way to it: a column of another branch is another column. */
    key: string;
    options: readonly HierarchicalOption[];
    rect: HierarchicalRect;
    /** `_hovered`: the row's index. */
    hovered?: number;
}

const rectContains = (rect: HierarchicalRect, point: { x: number; y: number }) => (point.x >= rect.x) && (point.x < (rect.x + rect.width)) && (point.y >= rect.y) && (point.y < (rect.y + rect.height));

/** The list, narrowed while its scrollbar shows. */
const innerList = (list: LayoutWindow): LayoutWindow | undefined => (('list' in list) ? list.list as LayoutWindow | undefined : undefined);

/** The list inside the column's border, its rows as wide as it scrolls. */
const arrangeColumn = ({ find, root }: TemplateWindows) => {
    const column = root();
    const nodes = find('nodes');

    if (!column || !nodes) return;

    nodes.setWidth(column.width - COLUMN_BORDER);
    nodes.setHeight(column.height - COLUMN_BORDER);

    const visible = innerList(nodes) ?? nodes;

    for (const row of getLayoutListItems(visible)) {
        row.setWidth(visible.width);
        findLayoutChildByName(row, 'node_label')?.setWidth(Math.max(0, visible.width - ROW_LABEL_SPACE));
        findLayoutChildByName(row, 'branch_arrow')?.setX(visible.width - ROW_ARROW_RIGHT);
    }
};

/** What the layout and the code give a drop-down without `colors`. */
const PLAIN_ROW_COLORS = { hovered: ROW_HOVERED_COLOR, selected: ROW_SELECTED_COLOR, rows: ROW_COLORS };

/** A window's `color`, which takes its alpha from the top byte. */
const opaque = (color: string) => (0xFF000000 | parseCssHexColor(color)) >>> 0;

/** A themed text is not etched. */
const textBinding = (colors: HierarchicalDropdownColors | null) => (colors ? { color: parseCssHexColor(colors.textColor), etchingColor: 0 } : {});

const rowColorsOf = (colors: HierarchicalDropdownColors | null) => (colors
    ? { hovered: opaque(colors.rowHoveredColor), selected: opaque(colors.rowSelectedColor), rows: colors.rowColors.map(opaque) }
    : PLAIN_ROW_COLORS);

interface HierarchicalColumnProps {
    template: Template;
    colors: HierarchicalDropdownColors | null;
    column: OpenColumn;
    value: string;
    onHover: (index: number, event: FederatedPointerEvent) => void;
    onChoose: (option: HierarchicalOption, index: number, event: FederatedPointerEvent) => void;
    onScroll: () => void;
}

const HierarchicalColumn = ({ template, colors, column, value, onHover, onChoose, onScroll }: HierarchicalColumnProps) => {
    const row = findTemplateChild(template.elements, ROW);

    if (!row) return null;

    const rowColors = rowColorsOf(colors);

    const rowColor = (option: HierarchicalOption, index: number) => {
        if (index === column.hovered) return rowColors.hovered;

        return (option.value === value) ? rowColors.selected : rowColors.rows[index % 2];
    };

    const items: TemplateItem[] = column.options.map((option, index) => ({
        key: String(index),
        from: row,
        bindings: {
            '': {
                color: rowColor(option, index),
                onPointerOver: event => onHover(index, event),
                onPointerTap: event => onChoose(option, index, event),
            },
            node_label: { caption: option.label, ...textBinding(colors) },
            branch_arrow: { visible: !!option.children, ...(colors && { color: opaque(colors.arrowColor) }) },
        },
    }));

    return (
        <FloatingPopup
            x={column.rect.x}
            y={column.rect.y}
            // The drop-down closes itself: a press on another of its columns is not outside it.
            onOutsideClick={() => undefined}
            layout={{ width: column.rect.width, height: column.rect.height }}
        >
            <TemplateWindow
                id={TEMPLATE}
                part={COLUMN}
                width={column.rect.width}
                height={column.rect.height}
                bindings={{
                    '': (colors && { style: colors.borderVariant, color: parseCssHexColor(colors.borderColor) }) ?? {},
                    nodes: { items, onScroll, scrollBarStyle: colors?.scrollbarVariant },
                }}
                arrange={arrangeColumn}
            />
        </FloatingPopup>
    );
};

export interface HierarchicalDropdownProps {
    options: readonly HierarchicalOption[];
    value: string;
    onSelect: (value: string) => void;
    /** What the closed drop-down shows for a value no option has. Default: nothing. */
    caption?: string;
    disabled?: boolean;
    colors?: HierarchicalDropdownColors | null;
}

/** As wide as the box it is in. */
export const HierarchicalDropdown = ({ options, value, onSelect, caption = '', disabled = false, colors = null }: HierarchicalDropdownProps) => {
    const template = useTemplate(TEMPLATE);
    const [ anchor, setAnchor ] = useState<Container | null>(null);
    const width = Math.floor(useLayoutSize(anchor).width);
    // From the first column to the deepest; none while closed.
    const [ columns, setColumns ] = useState<readonly OpenColumn[]>([]);
    const columnsRef = useLatest(columns);
    const open = columns.length > 0;
    const rowHeight = (template && findTemplateChild(template.elements, ROW)?.height) ?? 0;

    const close = () => setColumns([]);

    const toggle = () => {
        if (open || !anchor || disabled || !options.length) return close();

        setColumns([ { key: '', options, rect: placeHierarchicalRoot(getGlobalRect(anchor), options.length, rowHeight, GetDesktopSize()) } ]);
    };

    /** The row's sub menu replaces whatever was open past its column. */
    const hover = (depth: number, index: number, event: FederatedPointerEvent) => {
        const column = columns[depth];

        if (!column || (column.hovered === index)) return;

        const children = column.options[index]?.children;
        const shown = [ ...columns.slice(0, depth), { ...column, hovered: index } ];

        if (children) {
            const branch = getGlobalRect(event.currentTarget);

            shown.push({ key: `${column.key}/${index}`, options: children, rect: placeHierarchicalBranch(column.rect, branch.y, children.length, rowHeight, width, GetDesktopSize()) });
        }

        setColumns(shown);
    };

    /** A branch only opens. */
    const choose = (depth: number, option: HierarchicalOption, index: number, event: FederatedPointerEvent) => {
        if (option.children) return hover(depth, index, event);

        close();
        onSelect(option.value);
    };

    const letGo = (depth: number) => setColumns(current => ((current[depth]?.hovered === undefined) ? current : [ ...current.slice(0, depth), { ...current[depth], hovered: undefined } ]));

    useEffect(() => {
        if (!open) return;

        // Each window is tested on its own, so a press between two columns is outside.
        const onPointerDown = (event: PointerEvent) => {
            const { canvas } = GetRenderer();

            if (!canvas) return;

            const point = ClientPointToStage(canvas, event.clientX, event.clientY);

            if (anchor && rectContains(getGlobalRect(anchor), point)) return;
            if (columnsRef.current.some(column => rectContains(column.rect, point))) return;

            setColumns([]);
        };

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;

            event.stopPropagation();
            setColumns([]);
        };

        const onResize = () => setColumns([]);

        window.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('keydown', onKeyDown, true);
        window.addEventListener('resize', onResize);

        return () => {
            window.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('keydown', onKeyDown, true);
            window.removeEventListener('resize', onResize);
        };
    }, [ open, anchor ]);

    return (
        <Box
            ref={setAnchor}
            layout={{ width: '100%', height: template?.height ?? 0 }}
        >
            {(width > 0) && (
                <TemplateWindow
                    id={TEMPLATE}
                    width={width}
                    bindings={{
                        '': { disableSection: disabled },
                        selector: { onPointerTap: toggle },
                        selection_label: { caption: hierarchicalCaption(options, value) || caption, ...textBinding(colors) },
                        ...(colors && {
                            selector_border: { style: colors.borderVariant, color: parseCssHexColor(colors.borderColor) },
                            down_arrow: { color: opaque(colors.arrowColor) },
                        }),
                    }}
                />
            )}
            {template && columns.map((column, depth) => (
                <HierarchicalColumn
                    key={column.key}
                    template={template}
                    colors={colors}
                    column={column}
                    value={value}
                    onHover={(index, event) => hover(depth, index, event)}
                    onChoose={(option, index, event) => choose(depth, option, index, event)}
                    onScroll={() => letGo(depth)}
                />
            ))}
        </Box>
    );
};
