/**
 * The window manager's drop-down with sub menus - build 116's `UnknownClass_7dd027`, drawn from its
 * `hierarchical_dropdown` layout. The AS3 build has none.
 *
 * - Closed, `selection_label` names the picked option with the branches it is in (`Ranch > Corn`).
 *   A click opens its first column under it, a second one closes it.
 * - A column (`UnknownClass_87fcd7`) is a clone of `column_template` on the desktop, a clone of
 *   `row_template` per option (`UnknownClass_cad0ce`): the rows shaded in turn, the picked one blue,
 *   the last one the pointer was on grey, a branch with an arrow. It scrolls past 300px.
 * - The pointer on a branch opens its column beside the row and closes any other; on any other row
 *   it closes those past its own column. A row keeps its hover while the pointer is in its sub menu,
 *   and scrolling its column lets it go, sub menu and all (`unk_1699d3`).
 * - A press outside the drop-down and its columns, Escape or a resized desktop closes it.
 *
 * Controlled: `value` is the picked option's, `onSelect` is called with each pick's. The columns open
 * with the options of that moment, as `unk_977333` closes the list it fills anew.
 */
import { GetRenderer } from '@nitrodevco/nitro-renderer';
import { Box, ClientPointToStage, findLayoutChildByName, findTemplateChild, FloatingPopup, GetDesktopSize, getGlobalRect, getLayoutListItems, LayoutWindow, Template, TemplateItem, TemplateWindows, useLatest, useLayoutSize } from '@nitrodevco/nitro-theme';
import { Container, FederatedPointerEvent } from 'pixi.js';
import { useEffect, useState } from 'react';

import { COLUMN_BORDER, hierarchicalCaption, HierarchicalOption, HierarchicalRect, placeHierarchicalBranch, placeHierarchicalRoot } from '#base/utils';

import { TemplateWindow } from './TemplateWindow';
import { useTemplate } from './useTemplate';

const TEMPLATE = 'habbo-window-manager-com/hierarchical_dropdown_xml';
const COLUMN = 'column_template';
const ROW = 'row_template';

/** `UnknownClass_cad0ce.updateColor`. */
const ROW_HOVERED_COLOR = 0xFFE0E0E0;
const ROW_SELECTED_COLOR = 0xFFB8E2FC;
const ROW_COLORS = [ 0xFFEFEFEF, 0xFFFAFAFA ];
/** `UnknownClass_cad0ce.resizeToWidth`: what a row keeps free of its label, and its arrow's distance from its right edge. */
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

/** The scrollable list's `scrollableWindow`, narrowed while its scrollbar shows. */
const innerList = (list: LayoutWindow): LayoutWindow | undefined => (('list' in list) ? list.list as LayoutWindow | undefined : undefined);

/** `UnknownClass_87fcd7.show`: the list inside the column's border, its rows as wide as it scrolls. */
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

interface HierarchicalColumnProps {
    template: Template;
    column: OpenColumn;
    value: string;
    onHover: (index: number, event: FederatedPointerEvent) => void;
    onChoose: (option: HierarchicalOption, index: number, event: FederatedPointerEvent) => void;
    onScroll: () => void;
}

const HierarchicalColumn = ({ template, column, value, onHover, onChoose, onScroll }: HierarchicalColumnProps) => {
    const row = findTemplateChild(template.elements, ROW);

    if (!row) return null;

    const rowColor = (option: HierarchicalOption, index: number) => {
        if (index === column.hovered) return ROW_HOVERED_COLOR;

        return (option.value === value) ? ROW_SELECTED_COLOR : ROW_COLORS[index % 2];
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
            node_label: { caption: option.label },
            branch_arrow: { visible: !!option.children },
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
                bindings={{ nodes: { items, onScroll } }}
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
}

/** As wide as the box it is in. */
export const HierarchicalDropdown = ({ options, value, onSelect, caption = '', disabled = false }: HierarchicalDropdownProps) => {
    const template = useTemplate(TEMPLATE);
    const [ anchor, setAnchor ] = useState<Container | null>(null);
    const width = Math.floor(useLayoutSize(anchor).width);
    // `_columns`, from the first one to the deepest; none while closed.
    const [ columns, setColumns ] = useState<readonly OpenColumn[]>([]);
    const columnsRef = useLatest(columns);
    const open = columns.length > 0;
    const rowHeight = (template && findTemplateChild(template.elements, ROW)?.height) ?? 0;

    const close = () => setColumns([]);

    const toggle = () => {
        if (open || !anchor || disabled || !options.length) return close();

        setColumns([ { key: '', options, rect: placeHierarchicalRoot(getGlobalRect(anchor), options.length, rowHeight, GetDesktopSize()) } ]);
    };

    /** `hover` and `expand`: the row's sub menu in place of whatever was open past its column. */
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

    /** `choose`: a branch only opens. */
    const choose = (depth: number, option: HierarchicalOption, index: number, event: FederatedPointerEvent) => {
        if (option.children) return hover(depth, index, event);

        close();
        onSelect(option.value);
    };

    /** `unk_1699d3`. */
    const letGo = (depth: number) => setColumns(current => ((current[depth]?.hovered === undefined) ? current : [ ...current.slice(0, depth), { ...current[depth], hovered: undefined } ]));

    useEffect(() => {
        if (!open) return;

        // `_onMouseDown`: each window is tested on its own, so a press between two columns is outside.
        const onPointerDown = (event: PointerEvent) => {
            const { canvas } = GetRenderer();

            if (!canvas) return;

            const point = ClientPointToStage(canvas, event.clientX, event.clientY);

            if (anchor && rectContains(getGlobalRect(anchor), point)) return;
            if (columnsRef.current.some(column => rectContains(column.rect, point))) return;

            setColumns([]);
        };

        // `unk_ebde77`.
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;

            event.stopPropagation();
            setColumns([]);
        };

        // `unk_fdda84` on the desktop's `WE_RESIZED`.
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
                        selection_label: { caption: hierarchicalCaption(options, value) || caption },
                    }}
                />
            )}
            {template && columns.map((column, depth) => (
                <HierarchicalColumn
                    key={column.key}
                    template={template}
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
