import type { TemplateElement } from '../templateData';
import type { WindowEventType } from './LayoutWindow';
import { LayoutWindow } from './LayoutWindow';
import { ListWindow } from './ListWindow';
import type { TemplateRect } from './templateLayoutTypes';
import { WindowParam as P } from './WindowParam';

/**
 * `ItemGridController` (`itemgrid`, `itemgrid_vertical`): a horizontal item list of vertical item
 * lists, its columns - fitted to their items (`scale_to_fit_items`) - its items filled in row by row.
 * The first row makes a column for each item while the next still fits the grid's width; after it,
 * item `n` goes into column `n % columns`.
 */
export class GridWindow extends ListWindow {
    private _rebuilding = false;
    private _verticalSpacing: number | undefined;

    constructor(element: TemplateElement, rect: TemplateRect, param: number, parent?: LayoutWindow, spacing?: number) {
        super(element, rect, param, parent, { horizontal: true, scaleToFit: true, reflectHorizontal: false, spacing });
    }

    /** `ItemGridController.verticalSpacing`: the columns' own spacing, the rows' gap, from then on over `spacing`. */
    public set verticalSpacing(spacing: number) {
        this._verticalSpacing = spacing;

        for (const column of this.columns) column.spacing = spacing;
    }

    /** `ItemGridController.update`: resized, the grid is rebuilt at its new width (`shouldRebuildGridOnResize`, on by default). */
    public override update(source: LayoutWindow, type: WindowEventType, related?: LayoutWindow): void {
        super.update(source, type, related);

        if (type === 'RESIZED' && source === this) this.rebuildGridStructure();
    }

    /**
     * `rebuildGridStructure`: the items taken out a row at a time - the first of each column in turn,
     * which is the order they were added in - the columns dropped, and the items added again.
     */
    private rebuildGridStructure(): void {
        const columns = this.columns;

        if (this._rebuilding || !columns.length) return;

        this._rebuilding = true;

        const items: LayoutWindow[] = [];
        const rows = Math.max(...columns.map(column => column.container.children.length));

        for (let row = 0; row < rows; row++) {
            for (const column of columns) {
                const item = column.container.children[row];

                if (item) items.push(item);
            }
        }

        for (const column of columns) this.container.removeChild(column);

        for (const item of items) this.push(item);

        this._rebuilding = false;
    }

    /**
     * `ItemGridIterator`: an XML child is added at the end - `addGridItemAt` (`offsetGridItemsForwards`): placed as
     * `addGridItem` places it, then each column re-arranged and sized to its items, and the grid's
     * container to its tallest column.
     */
    public override push(child: LayoutWindow): void {
        this.addGridItem(child);

        let tallest = 0;

        for (const column of this.columns) {
            column.arrange();
            column.setHeight(column.container.height);
            tallest = Math.max(tallest, column.height);
        }

        this.container.setHeight(tallest);
    }

    private get columns(): ListWindow[] {
        return this.container.children.filter((child): child is ListWindow => child instanceof ListWindow);
    }

    /** `ItemGridController.addGridItem` (`resolveColumnForNextItem`). */
    public addGridItem(item: LayoutWindow): void {
        const columns = this.columns;

        if (!columns.length) {
            this.addColumn(item);

            return;
        }

        const count = columns.reduce((total, column) => total + column.container.children.length, 0);
        let target = columns[0];

        if (count > 0) {
            const last = columns[(count - 1) % columns.length];
            const index = columns.indexOf(last);
            const rowDone = index === columns.length - 1;

            // Still the first row, and room across for one more: a new column.
            if (rowDone && last.container.children.length === 1 && (last.x + last.width + item.width) <= this.width) {
                this.addColumn(item);

                return;
            }

            target = columns[rowDone ? 0 : index + 1];
        }

        target.addListItem(item);

        if (item.width > target.width) target.setWidth(item.width);
        if (item.y + item.height > target.height) target.setHeight(item.y + item.height);
    }

    /** `ItemGridController.addColumnForItem`: a column, sized to its first item, spaced by the grid's `verticalSpacing` if set, else its `spacing`. */
    private addColumn(item: LayoutWindow): void {
        const column = new ListWindow(undefined, { x: 0, y: 0, width: Math.max(item.width, 0), height: Math.max(item.height, 0) }, P.parentGraphics, undefined, { spacing: this._verticalSpacing ?? this._spacing });

        this.addListItem(column);
        column.addListItem(item);
    }
}
