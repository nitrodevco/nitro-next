/**
 * The Flash client's generic table, `com.sulake.habbo.window.utils.tableview.TableView`, with
 * everything it is built from: `TableColumn`, `TableCell`, `CellTemplate`, `TableCellView`,
 * `TableRowModel`, `TableRowView` and `ITableObject`. Geometry and colours are those of
 * `table_view_xml` (layout `wired_menu_table_view`) and the constants of the `.as` files.
 *
 * It is a controlled component: the rows are data (`rows` + `getRowId` + `getCell` stand in
 * for `setObjects` and `ITableObject.identifier` / `getTableCell`), the selection may be owned
 * by the caller (`selectedId`), and the four Flash callbacks are props.
 *
 * What maps onto what:
 * - `TableView.initialize(columns, showHeader, canSelect)` -> `columns`, `showHeader`, `canSelect`.
 * - `TableView.getCellWidth` / `rowWidth` / `resizeHorizontally` -> widths are `int(rowWidth * widthFactor)`
 *   of the measured contents box, less `SCROLLBAR_OFFSET` while the list scrolls.
 * - `TableView.trySelect`, `onHover`, `onEnterNewCellValue` -> `onRowClicked`, `onRowSelected`,
 *   `onRowHovered`, `onCellEdit`. As in `setObjects` / `clear`, a selected or hovered row that
 *   leaves the data reports `null`. Build 135's `TableRowView` hovers a row on `WME_MOVE` too and
 *   lets it go only for a window outside it (`windowIsChild`), and its table lets the hovered row go
 *   as the list scrolls (`onScrolled`), as the row moves to another index (`setObjects`) and as its
 *   view is recycled (`manageRowViews`). `hoveredId` lets a caller take the hover off a row
 *   (`UsersView._disposed3` -> `onHover(null)`).
 * - `TableView.scrollToTop` / `resetScrollingNextUpdate` -> `scrollResetKey`.
 * - `TableView.getGlobalRowRectangle` -> the second argument of `onRowHovered`.
 * - `TableRowView.updateColor` -> zebra rows, grey when selected, blue when selected and the
 *   last press was on a row (`hasFocus`, dropped again by `onClickAway`).
 * - `TableCellView` -> text and link cells, the extra button, the tooltip (the full text when it
 *   was shortened), double click to inspect/edit (`onDoubleClick`, `onInputEdit`,
 *   `onInputFocusOut`) and the highlight flash (`highlight`, `easeInOutCubic`).
 * - A `custom` cell is this port's addition: the subclass windows put buttons into cells, and a
 *   render prop is how a React caller does that.
 *
 * Flash has no sorting in `TableView`; the windows ask the server for a sort order instead.
 *
 * Every text is style 3 with no `text_style` var, which the Ubuntu theme reads as `u_regular`;
 * `column_name` adds `bold` and `element_link` `underline` over it.
 *
 * `manageRowViews`: only the rows in view are mounted, the window widened by `SCROLL_BUFFER_MINIMAL`
 * and rounded out to `LAZY_CHUNKING` rows (`visibleRangeFirstIndex` / `visibleRangeLastIndex`), with
 * a spacer above and below standing in for the rest, as Flash's first and last list items do. The
 * contract element picker lists every furni type (18,000 rows), which mounted at once froze the
 * client. Not carried over: the row pool and the `DeBouncer`; React reuses the cells by key.
 */
import { Container as PixiContainer, FederatedPointerEvent } from 'pixi.js';
import { ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { useTranslation } from '#base/context/system';
import { Border, Box, BoxLayout, getGlobalRect, GlobalRect, isDoubleClick, Region, ScrollArea, TextInput, ThemeImage, ThemeText, useLatest, useLayoutSize, useOutsideClick } from '#base/theme';

import { fitTableText, measureTableText } from './tableText';

/** `element_text` / `element_link` / `element_input` / `column_name`: style 3 without a `text_style` var. */
const CELL_TEXT_STYLE = 'u_regular';
/** `table_element`'s `tool_tip_delay`. */
const CELL_TOOLTIP_DELAY = 0;

/** `TableView.TABLE_MARGIN`: `table_contents` sits 5px inside `table_border` on every side. */
const TABLE_MARGIN = 5;
/** `TableView.SCROLLBAR_OFFSET`: what a visible scrollbar takes off the row width. */
const SCROLLBAR_OFFSET = 21;
/** The theme scrollbar's own width; the rest of `SCROLLBAR_OFFSET` is the gap beside it. */
const SCROLLBAR_WIDTH = 17;
/** `table_titlerow`. */
const TITLE_ROW_HEIGHT = 23;
/** `splitter`: 1px of `0x50000000`. */
const SPLITTER_HEIGHT = 1;
const SPLITTER_ALPHA = 0x50 / 0xFF;
/** `table_row` / `table_element`. */
const ROW_HEIGHT = 20;
/** `element_text`, `column_name`, `link_container`, `highlight_border`. */
const TEXT_HEIGHT = 17;
/** `margin_left` / `margin_right` of `column_name` and `element_text`. */
const TEXT_MARGIN = 4;
/** The 2px `TextField` gutter on each side of a rendered text. */
const TEXT_GUTTER = 2;

/** `TableRowView`'s four colours: selected with focus, selected, even row, odd row. */
const ROW_COLOR_SELECTED_FOCUS = '#b8e2fc';
const ROW_COLOR_SELECTED = '#d1d1d1';
const ROW_COLOR_EVEN = '#eaeaea';
const ROW_COLOR_ODD = '#f9f9f9';

/** `TableCellView.highlight`: 500 ms in 16 ms steps, up to a blend of 0.35. */
const HIGHLIGHT_STEP_MS = 16;
const HIGHLIGHT_STEPS = Math.trunc(500 / HIGHLIGHT_STEP_MS);
const HIGHLIGHT_MAX_BLEND = 0.35;
const HIGHLIGHT_COLOR = '#4fbce3';

/** `TableView.LAZY_CHUNKING`: the mounted range starts and ends on a multiple of this many rows. */
const LAZY_CHUNKING = 30;
/** `TableView.scrollBuffer` outside the minimal resources mode (`SCROLL_BUFFER_MINIMAL`): extra rows before the first in view. */
const SCROLL_BUFFER = 2;

/** `TableView.visibleRangeFirstIndex` / `visibleRangeLastIndex`: the rows to mount, both ends included. */
const getWiredTableVisibleRange = (rowCount: number, scrollTop: number, viewportHeight: number): [ number, number ] => {
    const firstInView = Math.trunc(scrollTop / ROW_HEIGHT);
    let first = Math.trunc(Math.min(firstInView - 1, rowCount - (viewportHeight / ROW_HEIGHT)));

    first -= SCROLL_BUFFER + (first % LAZY_CHUNKING);

    const lastInView = Math.trunc((scrollTop + viewportHeight) / ROW_HEIGHT);
    const last = Math.min(lastInView + 1, rowCount - 1);

    return [ Math.max(0, first), last + (SCROLL_BUFFER + LAZY_CHUNKING - (last % LAZY_CHUNKING)) ];
};

const LINK_COLOR = '#0000ee';
const EMPTY_TEXT_COLOR = '#333333';

/** `TableColumn`'s fourth argument. Flash stores `"left"` as `autoSize = "none"`. */
export type TableAlignment = 'left' | 'center' | 'right';

/** `TableColumn`. */
export interface TableColumn {
    id: string;
    /** `columnName`, already translated. */
    title: string;
    /** `widthFactor`: the share of the row width, 0-1. The factors of a table add up to 1. */
    widthFactor: number;
    /** `"center"` when omitted, as in Flash. */
    alignment?: TableAlignment;
}

/** `TableCell.setExtraBtn(assetUri, callback)`: the 20x20 bitmap at the cell's right edge. */
export interface TableExtraButton {
    /** The image, e.g. `LayoutImage('habbo-window-manager-com/icons_info_grey.png')`. */
    src: string;
    /** Without one the button shows no hand cursor (`interactiveCursorDisabled`). */
    onClick?: () => void;
}

/** `TableCell` of type 0 (text) or 1 (link). */
export interface TableTextCell {
    /** `'text'` when omitted. */
    type?: 'text' | 'link';
    /** `contents`. */
    text: string;
    /** `textColor`, text cells only; black when omitted. */
    textColor?: string;
    /** `isEditable`: double click opens an input, Enter reports the value through `onCellEdit`. */
    editable?: boolean;
    /** `isInspectable`: double click opens the input read-only, to select and copy from. */
    inspectable?: boolean;
    /** `textFieldValue`: what the input opens with; `text` when omitted. */
    textFieldValue?: string;
    /** `linkClickCallback`, link cells only. */
    onLinkClick?: () => void;
    /** `highlightOnChange`: flash the cell when `text` changes while the row stays. */
    highlightOnChange?: boolean;
    /** `tooltipText`. Without one a shortened text cell shows its full text. */
    tooltip?: string;
    extraButton?: TableExtraButton;
}

/** What a `custom` cell's renderer is told about the box it fills. */
export interface TableCellRenderInfo {
    width: number;
    height: number;
    selected: boolean;
}

/** Arbitrary content in a cell. The content lives inside the row, so a press on it selects the row unless it stops the event. */
export interface TableCustomCell {
    type: 'custom';
    render: (info: TableCellRenderInfo) => ReactNode;
    tooltip?: string;
}

export type TableCell = TableTextCell | TableCustomCell;

export interface TableViewProps<T extends object> {
    columns: readonly TableColumn[];
    rows: readonly T[];
    /** `ITableObject.identifier`. */
    getRowId: (row: T) => string;
    /** `ITableObject.getTableCell(columnId)`. */
    getCell: (row: T, columnId: string) => TableCell;
    /** `initialize`'s second argument: the title row and its splitter. On by default. */
    showHeader?: boolean;
    /** `initialize`'s third argument: whether a press selects the row. On by default. */
    canSelect?: boolean;
    /** Pass to own the selection (`null` for none); leave out to let the table keep it. */
    selectedId?: string | null;
    /** `nothing_to_display_text`; `wiredmenu.table.empty` when omitted. */
    emptyText?: string;
    /** `scrollToTop` / `resetScrollingNextUpdate`: the list returns to the top whenever this changes. */
    scrollResetKey?: unknown;
    /** The scrollbar skin; follows the enclosing `Frame` when omitted. */
    scrollVariant?: string;
    /** `onRowClickedCallback`: every press on a row, selected already or not. */
    onRowClicked?: (row: T) => void;
    /** `onRowSelectedCallback`: the selection changed; `null` when the selected row left the data. */
    onRowSelected?: (row: T | null) => void;
    /** `onRowHoveredCallback`, with the row's on-screen box (`getGlobalRowRectangle`). */
    onRowHovered?: (row: T | null, rect: GlobalRect | null) => void;
    /**
     * Pass to follow a hover the caller keeps (`null` for none): a row it is not, the table takes
     * the hover off without reporting it, and the pointer moving over the row hovers it again.
     */
    hoveredId?: string | null;
    /** `onCellEditCallback`. */
    onCellEdit?: (row: T, columnId: string, value: string) => void;
    /** The `table_container` box. Fills its flex parent when omitted; pass `{ width, height }` for a fixed table. */
    layout?: BoxLayout;
}

/** `TableCellView.easeInOutCubic` as `highlight` calls it (start 0, change 0.35). Despite the name it is a parabola that peaks at 40%. */
const highlightBlend = (step: number): number => {
    const t = ((step / HIGHLIGHT_STEPS) * 1.75) - 0.7;

    return Math.max(0, HIGHLIGHT_MAX_BLEND * (1 - (t * t)));
};

/** Keys a read-only (inspectable, not editable) input lets through: moving, selecting, copying, leaving. */
const isReadOnlyKey = (event: KeyboardEvent): boolean => {
    if (event.ctrlKey || event.metaKey) return [ 'a', 'c' ].includes(event.key.toLowerCase());

    return [ 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Shift', 'Enter', 'Escape', 'Tab' ].includes(event.key);
};

interface TitleCellProps {
    column: TableColumn;
    width: number;
}

/** One `column_name` clone of `TableView.initializeColumns`: `u_regular` made bold, margins of 4, aligned like its column. */
const TitleCell = ({ column, width }: TitleCellProps) => {
    const alignment = column.alignment ?? 'center';
    const textWidth = Math.max(0, width - (TEXT_MARGIN * 2));
    // `u_bold` is `u_regular` with `bold` on - the format `column_name` draws in.
    const clips = (measureTableText(column.title, 'u_bold') + (TEXT_GUTTER * 2)) > textWidth;

    return (
        <Box layout={{ width, height: TITLE_ROW_HEIGHT, flexShrink: 0, overflow: clips ? 'hidden' : undefined }}>
            <ThemeText
                text={column.title}
                textStyle={CELL_TEXT_STYLE}
                flashFormat={{ bold: true }}
                textOptions={{ align: alignment }}
                verticalAlign="top"
                layout={{ position: 'absolute', left: TEXT_MARGIN, top: 2, width: textWidth, height: TEXT_HEIGHT }}
            />
        </Box>
    );
};

interface CellProps {
    cell: TableTextCell;
    alignment: TableAlignment;
    width: number;
    onEdit: (value: string) => void;
}

/** `TableCellView` for a text or link `TableCell`. */
const TextCell = ({ cell, alignment, width, onEdit }: CellProps) => {
    const { type = 'text', text, textColor, editable = false, inspectable = false, textFieldValue, onLinkClick, highlightOnChange = false, tooltip, extraButton } = cell;
    const [ inputValue, setInputValue ] = useState<string | null>(null);
    const [ shownText, setShownText ] = useState(text);
    const [ highlight, setHighlight ] = useState<number | null>(null);
    const [ highlightRun, setHighlightRun ] = useState(0);

    // TableCellView.update: a changed cell of a row that stays flashes, unless a flash is still running.
    if (shownText !== text) {
        setShownText(text);

        // ...and unless its input is open, where Flash only refreshes the contents.
        if (highlightOnChange && (highlight === null) && (inputValue === null)) {
            setHighlight(0);
            setHighlightRun(run => run + 1);
        }
    }

    // TableCellView.highlight: the timer behind the flash.
    useEffect(() => {
        if (!highlightRun) return;

        let step = 0;

        const timer = setInterval(() => {
            step++;

            if (step >= HIGHLIGHT_STEPS) {
                clearInterval(timer);
                setHighlight(null);

                return;
            }

            setHighlight(highlightBlend(step));
        }, HIGHLIGHT_STEP_MS);

        return () => clearInterval(timer);
    }, [ highlightRun ]);

    const isLink = (type === 'link');
    const textWidth = Math.max(0, width - (TEXT_MARGIN * 2));
    // TextController only replaces an overflow for autoSize "none" (a "left" column) and "right".
    const fitted = useMemo(() => ((isLink || alignment === 'center') ? { text, overflown: false } : fitTableText(text, CELL_TEXT_STYLE, textWidth)), [ isLink, alignment, text, textWidth ]);
    const naturalWidth = useMemo(() => measureTableText(text, CELL_TEXT_STYLE) + (TEXT_GUTTER * 2), [ text ]);
    const clips = isLink ? (naturalWidth > width) : ((alignment === 'center') && (naturalWidth > textWidth));
    const isInspecting = (inputValue !== null);

    // TableCellView.onDoubleClick
    const openInput = () => {
        if (!isDoubleClick()) return;

        setInputValue(textFieldValue ?? text);
    };

    return (
        <Region
            tooltip={tooltip ?? (fitted.overflown ? text : undefined)}
            tooltipDelay={CELL_TOOLTIP_DELAY}
            cursor="default"
            onPointerTap={(editable || inspectable) ? openInput : undefined}
            layout={{ width, height: ROW_HEIGHT, flexShrink: 0, overflow: clips ? 'hidden' : undefined }}
        >
            {(highlight !== null) && (
                <Border
                    variant="2"
                    tintColor={HIGHLIGHT_COLOR}
                    blend={highlight}
                    layout={{ position: 'absolute', left: 2, right: 2, top: 1, height: TEXT_HEIGHT }}
                />
            )}
            {!isInspecting && !isLink && (
                <ThemeText
                    text={fitted.text}
                    textStyle={CELL_TEXT_STYLE}
                    textOptions={{ fill: textColor ?? '#000000', align: alignment }}
                    verticalAlign="top"
                    layout={{ position: 'absolute', left: TEXT_MARGIN, top: 1, width: textWidth, height: TEXT_HEIGHT }}
                />
            )}
            {!isInspecting && isLink && (
                // CellTemplate.fixAlignmentsAndAdd: centred, or from the left edge when wider than the cell.
                <Box layout={{ position: 'absolute', left: 0, right: 0, top: 1, height: TEXT_HEIGHT, flexDirection: 'row', justifyContent: clips ? 'flex-start' : 'center' }}>
                    <Region
                        cursor="pointer"
                        // `link_container` is a window of its own: its click is not the cell's double click.
                        onPointerTap={(event) => {
                            event.stopPropagation();
                            onLinkClick?.();
                        }}
                        layout={{ height: TEXT_HEIGHT, flexShrink: 0 }}
                    >
                        <ThemeText
                            text={text}
                            textStyle={CELL_TEXT_STYLE}
                            textOptions={{ fill: LINK_COLOR }}
                            flashFormat={{ underline: true }}
                            verticalAlign="top"
                            layout={{ height: TEXT_HEIGHT }}
                        />
                    </Region>
                </Box>
            )}
            {isInspecting && (
                // `element_input` does not carry the row's WME_DOWN listener, so a press in it is not a row click.
                <Box
                    onPointerDown={event => event.stopPropagation()}
                    layout={{ position: 'absolute', left: 5, right: 5, top: 1, height: 18 }}
                >
                    <TextInput
                        value={inputValue}
                        onChange={(value) => {
                            if (editable) setInputValue(value);
                        }}
                        // TableCellView.onInputEdit: Enter hands an editable cell's value over and the cell shows its text again; it does nothing in a read-only one.
                        onEnter={() => {
                            if (!editable) return;

                            onEdit(inputValue);
                            setInputValue(null);
                        }}
                        onKeyDown={event => !editable && !isReadOnlyKey(event)}
                        focused={true}
                        // TableCellView.onInputEdit's Escape (it blurs the input) and onInputFocusOut.
                        onFocusChange={(focused) => {
                            if (!focused) setInputValue(null);
                        }}
                        textStyle={CELL_TEXT_STYLE}
                        flashPlacement
                        // `background="true"` with no colour: Flash fills nothing behind `element_input`.
                        backgroundColor={null}
                        focusedBackgroundColor={null}
                        layout={{ width: '100%', height: '100%' }}
                    />
                </Box>
            )}
            {extraButton && (
                // `extra_button` only listens for clicks and hover in Flash, so a press on it does not select the row.
                <Region
                    stopsPropagation
                    cursor={extraButton.onClick ? 'pointer' : 'default'}
                    onPointerTap={(event) => {
                        event.stopPropagation();
                        extraButton.onClick?.();
                    }}
                    layout={{ position: 'absolute', right: 3, top: 0, width: 20, height: ROW_HEIGHT }}
                >
                    <ThemeImage
                        src={extraButton.src}
                        bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center' }}
                        layout={{ position: 'absolute', left: 0, top: 0, width: 20, height: 20 }}
                    />
                </Region>
            )}
        </Region>
    );
};

export const TableView = <T extends object>({ columns, rows, getRowId, getCell, showHeader = true, canSelect = true, selectedId: controlledSelectedId, emptyText, scrollResetKey, scrollVariant, onRowClicked, onRowSelected, onRowHovered, hoveredId: controlledHoveredId, onCellEdit, layout }: TableViewProps<T>) => {
    const t = useTranslation();
    const [ contentsNode, setContentsNode ] = useState<PixiContainer | null>(null);
    const [ ownSelectedId, setOwnSelectedId ] = useState<string | null>(null);
    const [ lostSelectedId, setLostSelectedId ] = useState<string | null>(null);
    const [ selectionLosses, setSelectionLosses ] = useState(0);
    const [ rowHasFocus, setRowHasFocus ] = useState(false);
    const [ scrollTop, setScrollTop ] = useState(0);
    const listRef = useRef<PixiContainer | null>(null);
    const rowsRef = useRef<PixiContainer | null>(null);
    const hoveredId = useRef<string | null>(null);
    // The hovered row's index as it was hovered (`TableRowModel.i`), and a `WME_OUT` waiting to learn where the pointer went.
    const hoveredIndex = useRef(-1);
    const pendingOut = useRef<string | null>(null);
    const lastScrollTop = useRef<number | undefined>(undefined);
    const contents = useLayoutSize(contentsNode);

    const onRowSelectedRef = useLatest(onRowSelected);
    const onRowHoveredRef = useLatest(onRowHovered);
    const getRowIdRef = useLatest(getRowId);

    const isControlled = (controlledSelectedId !== undefined);
    const selectedId = isControlled ? controlledSelectedId : ownSelectedId;
    const rowIds = useMemo(() => new Set(rows.map(getRowId)), [ rows, getRowId ]);
    const selectionLost = (selectedId !== null) && !rowIds.has(selectedId);

    // TableView.setObjects / clear: the selected row is no longer among the objects.
    if (selectionLost && (lostSelectedId !== selectedId)) {
        setLostSelectedId(selectedId);
        setSelectionLosses(count => count + 1);

        if (!isControlled) setOwnSelectedId(null);
    } else if (!selectionLost && (selectedId !== null) && (lostSelectedId !== null)) {
        setLostSelectedId(null);
    }

    useEffect(() => {
        if (selectionLosses) onRowSelectedRef.current?.(null);
    }, [ selectionLosses ]);

    // TableView.onHover: the row the pointer is over, reported as it changes.
    const setHovered = useCallback((row: T | null, index: number, target: PixiContainer | null) => {
        const id = row ? getRowIdRef.current(row) : null;

        if (hoveredId.current === id) return;

        hoveredId.current = id;
        hoveredIndex.current = index;
        onRowHoveredRef.current?.(row, (row && target) ? getGlobalRect(target) : null);
    }, [ getRowIdRef, onRowHoveredRef ]);

    // TableView.setObjects / clear: the hovered row is no longer among the objects, or (build 135) at another index.
    useEffect(() => {
        if (hoveredId.current === null) return;

        const index = rowIds.has(hoveredId.current) ? rows.findIndex(row => getRowId(row) === hoveredId.current) : -1;

        if (index !== hoveredIndex.current) setHovered(null, -1, null);
    }, [ rowIds ]);

    // A caller's hover (`hoveredId`) that left the row: taken off it unreported.
    useLayoutEffect(() => {
        if ((controlledHoveredId === undefined) || (controlledHoveredId === hoveredId.current)) return;

        hoveredId.current = controlledHoveredId;
        hoveredIndex.current = (controlledHoveredId === null) ? -1 : rows.findIndex(row => getRowId(row) === controlledHoveredId);
    }, [ controlledHoveredId ]);

    // Build 135's `onScrolled`: the list moving lets the hovered row go. The scroll area reports its offset on mount too.
    const handleScrollChange = useCallback((offset: number) => {
        setScrollTop(offset);

        if ((lastScrollTop.current !== undefined) && (lastScrollTop.current !== offset)) setHovered(null, -1, null);

        lastScrollTop.current = offset;
    }, [ setHovered ]);

    // TableRowView.onClickAway: a press anywhere but on a row takes the focus colour off the selection.
    useOutsideClick(listRef, () => setRowHasFocus(false), rowHasFocus);
    useOutsideClick(rowsRef, () => setRowHasFocus(false), rowHasFocus);

    // TableRowView.onDown -> TableView.trySelect(object, true)
    const handleRowDown = (row: T) => {
        setRowHasFocus(true);
        onRowClicked?.(row);

        if (!canSelect) return;

        const id = getRowId(row);

        if (selectedId === id) return;

        if (!isControlled) setOwnSelectedId(id);

        onRowSelected?.(row);
    };

    // TableRowView.onHoverOver (`WME_OVER`, and since build 135 `WME_MOVE`) -> TableView.onHover
    const handleRowOver = (row: T, index: number, event: FederatedPointerEvent) => {
        pendingOut.current = null;
        setHovered(row, index, event.currentTarget);
    };

    /*
     * TableRowView.onHoverOut: build 135 lets the row go only when the pointer went to a window outside
     * it (`windowIsChild(container, event.related)`). Pixi sends the `pointerout` before the
     * `pointerover` of where the pointer went, which reaches the row as it bubbles from a child of
     * its own; so the out waits until the pointer's move is over.
     */
    const handleRowOut = (row: T) => {
        const id = getRowId(row);

        if (hoveredId.current !== id) return;

        pendingOut.current = id;

        queueMicrotask(() => {
            if (pendingOut.current !== id) return;

            pendingOut.current = null;

            if (hoveredId.current === id) setHovered(null, -1, null);
        });
    };

    // TableView.updateTableItemsHeight / onScrollBarVisibilityMayHaveChanged / rowWidth / getCellWidth
    const headerHeight = showHeader ? (TITLE_ROW_HEIGHT + SPLITTER_HEIGHT) : 0;
    const listHeight = Math.max(0, contents.height - headerHeight);
    const isScrollBarVisible = (contents.height > 0) && ((rows.length * ROW_HEIGHT) > listHeight);
    const rowWidth = Math.max(0, Math.trunc(contents.width) - (isScrollBarVisible ? SCROLLBAR_OFFSET : 0));
    const cellWidths = columns.map(column => Math.trunc(rowWidth * column.widthFactor));
    // TableView.manageRowViews: the rows in view and the spacers standing in for the rest.
    const [ firstRow, lastRow ] = getWiredTableVisibleRange(rows.length, scrollTop, listHeight);
    const topSpace = firstRow * ROW_HEIGHT;
    const bottomSpace = Math.max(0, rows.length - 1 - lastRow) * ROW_HEIGHT;

    // Build 135's `manageRowViews`: the hovered row's view recycled, out of the mounted range.
    useEffect(() => {
        if ((hoveredId.current !== null) && ((hoveredIndex.current < firstRow) || (hoveredIndex.current > lastRow))) setHovered(null, -1, null);
    }, [ firstRow, lastRow, setHovered ]);

    return (
        <Border
            variant="0"
            layout={{ flex: 1, minWidth: 0, minHeight: 0, ...layout }}
        >
            <Box
                ref={setContentsNode}
                layout={{ position: 'absolute', left: TABLE_MARGIN, right: TABLE_MARGIN, top: TABLE_MARGIN, bottom: TABLE_MARGIN, flexDirection: 'column' }}
            >
                {showHeader && (
                    <>
                        <Box layout={{ width: rowWidth, height: TITLE_ROW_HEIGHT, flexShrink: 0, flexDirection: 'row' }}>
                            {columns.map((column, index) => (
                                <TitleCell
                                    key={column.id}
                                    column={column}
                                    width={cellWidths[index]}
                                />
                            ))}
                        </Box>
                        <Region
                            backgroundColor="#000000"
                            backgroundAlpha={SPLITTER_ALPHA}
                            layout={{ width: rowWidth, height: SPLITTER_HEIGHT, flexShrink: 0 }}
                        />
                    </>
                )}
                {(rowWidth > 0) && (
                    <ScrollArea
                        ref={listRef}
                        variant={scrollVariant}
                        scrollResetKey={scrollResetKey}
                        onScrollChange={handleScrollChange}
                        layout={{ flex: 1, gap: SCROLLBAR_OFFSET - SCROLLBAR_WIDTH }}
                        contentLayout={{ position: 'relative', width: '100%', flexDirection: 'column' }}
                    >
                        <Box
                            ref={rowsRef}
                            layout={{ width: rowWidth, flexDirection: 'column', flexShrink: 0 }}
                        >
                            {(topSpace > 0) && <Box layout={{ width: rowWidth, height: topSpace, flexShrink: 0 }} />}
                            {rows.slice(firstRow, lastRow + 1).map((row, offset) => {
                                const index = firstRow + offset;
                                const id = getRowId(row);
                                const isSelected = canSelect && (id === selectedId);
                                // TableRowView.updateColor
                                const color = isSelected
                                    ? (rowHasFocus ? ROW_COLOR_SELECTED_FOCUS : ROW_COLOR_SELECTED)
                                    : ((index % 2 === 0) ? ROW_COLOR_EVEN : ROW_COLOR_ODD);

                                return (
                                    <Region
                                        key={id}
                                        backgroundColor={color}
                                        cursor="default"
                                        onPointerDown={() => handleRowDown(row)}
                                        onPointerOver={event => handleRowOver(row, index, event)}
                                        onPointerMove={event => handleRowOver(row, index, event)}
                                        onPointerOut={() => handleRowOut(row)}
                                        layout={{ width: rowWidth, height: ROW_HEIGHT, flexShrink: 0, flexDirection: 'row' }}
                                    >
                                        {columns.map((column, columnIndex) => {
                                            const cell = getCell(row, column.id);
                                            const width = cellWidths[columnIndex];

                                            if (cell.type === 'custom') {
                                                return (
                                                    <Region
                                                        key={column.id}
                                                        tooltip={cell.tooltip}
                                                        tooltipDelay={CELL_TOOLTIP_DELAY}
                                                        cursor="default"
                                                        layout={{ width, height: ROW_HEIGHT, flexShrink: 0 }}
                                                    >
                                                        {cell.render({ width, height: ROW_HEIGHT, selected: isSelected })}
                                                    </Region>
                                                );
                                            }

                                            return (
                                                <TextCell
                                                    key={column.id}
                                                    cell={cell}
                                                    alignment={column.alignment ?? 'center'}
                                                    width={width}
                                                    onEdit={value => onCellEdit?.(row, column.id, value)}
                                                />
                                            );
                                        })}
                                    </Region>
                                );
                            })}
                            {(bottomSpace > 0) && <Box layout={{ width: rowWidth, height: bottomSpace, flexShrink: 0 }} />}
                        </Box>
                    </ScrollArea>
                )}
            </Box>
            {!rows.length && (
                // TableView.updateEmptyText: `empty_container` starts under the title row and ends with `table_contents`.
                <Box layout={{ position: 'absolute', left: 0, right: 0, top: headerHeight, bottom: TABLE_MARGIN * 2, alignItems: 'center', justifyContent: 'center' }}>
                    <ThemeText
                        text={emptyText ?? t('wiredmenu.table.empty')}
                        textStyle="u_regular"
                        textOptions={{ fill: EMPTY_TEXT_COLOR }}
                    />
                </Box>
            )}
        </Border>
    );
};
