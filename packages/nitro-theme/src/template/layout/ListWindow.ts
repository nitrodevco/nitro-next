import type { TemplateElement } from '../templateData';
import { flashBool, int } from './layoutValues';
import type { WindowEventType } from './LayoutWindow';
import { LayoutWindow } from './LayoutWindow';
import { ListContainer } from './ListContainer';
import type { TemplateRect } from './templateLayoutTypes';
import { WindowParam as P } from './WindowParam';

/** What an item list is made with, over what its element's variables and type give. */
interface ListOptions {
    horizontal?: boolean;
    spacing?: number;
    scaleToFit?: boolean;
    /**
     * An `ItemGridController`, whose `resize_on_item_update` is its container's param flag to reflect a
     * change of height, as the `ItemListController` constructor sets it before the grid is horizontal.
     */
    reflectsHeight?: boolean;
}

/**
 * `ItemListController`: its visible items in an inner `_CONTAINER`, one after another, `spacing`
 * apart. With `resize_on_item_update` the list takes the container's length, rather than reflecting
 * its change, which a list kept at its `height_min` would add to the minimum.
 */
export class ListWindow extends LayoutWindow {
    public readonly container: LayoutWindow;
    protected readonly _horizontal: boolean;
    protected _spacing: number;
    private readonly _autoArrange: boolean;
    private readonly _resizeOnItemUpdate: boolean;
    private _scaleToFit: boolean;
    private _length = 0;
    private _breadth = 0;
    private _arranging = false;
    private _resizing = false;

    constructor(element: TemplateElement | undefined, rect: TemplateRect, param: number, parent?: LayoutWindow, options: ListOptions = {}) {
        super(element, rect, param, parent);

        const vars = element?.vars ?? {};

        this._horizontal = options.horizontal ?? element?.tag === 'itemlist_horizontal';
        // `ThemeManager`'s defaults, over which the layout's variables go.
        this._spacing = options.spacing ?? (typeof vars.spacing === 'number' ? int(vars.spacing) : 0);
        this._autoArrange = vars.auto_arrange_items === undefined ? true : flashBool(vars.auto_arrange_items);
        this._scaleToFit = options.scaleToFit ?? flashBool(vars.scale_to_fit_items);

        const resizes = flashBool(vars.resize_on_item_update);
        const reflect = (resizes && options.reflectsHeight) ? P.reflectV : 0;

        this._resizeOnItemUpdate = resizes && !options.reflectsHeight;

        this.container = new ListContainer(this, { x: 0, y: 0, width: this.width, height: this.height }, (P.parentGraphics | reflect) >>> 0);
    }

    /**
     * An XML child is added at the end and the whole list re-arranged, so a hidden item takes no
     * room from the start. `addListItem` instead places it after the last, shown or not.
     */
    public override push(child: LayoutWindow): void {
        this.addListItemAt(child, this.container.children.length);
    }

    public override get scrollableRegion(): { width: number; height: number } {
        return { width: this.container.width, height: this.container.height };
    }

    /** `IItemListWindow.spacing`: the gap between items, for the items placed from now on. */
    public set spacing(spacing: number) {
        this._spacing = spacing;
    }

    /** `ItemListController.set spacing`: a changed gap re-arranges the list (`updateScrollAreaRegion`). */
    public override setSpacing(spacing: number): void {
        if (spacing === this._spacing) return;

        this._spacing = spacing;
        this.arrange();
    }

    public override getSpacing(): number {
        return this._spacing;
    }

    public override get listItems(): readonly LayoutWindow[] {
        return this.container.children;
    }

    public override arrangeListItems(): void {
        this.arrange();
    }

    /** `IItemListWindow.scaleToFitItems`: whether the list's breadth grows to its widest item. */
    public set scaleToFitItems(scaleToFit: boolean) {
        this._scaleToFit = scaleToFit;
    }

    public addListItemAt(item: LayoutWindow, index: number): void {
        this.container.addChildAt(item, index);
        this.arrange();
    }

    public addListItem(item: LayoutWindow): void {
        this._arranging = true;

        const count = this.container.children.length;

        if (this._horizontal) {
            item.setX(this._length + (count > 0 ? this._spacing : 0));
            this._length = item.x + item.width;
            this.container.setWidth(this._length);
        } else {
            if (this._autoArrange) {
                item.setY(this._breadth + (count > 0 ? this._spacing : 0));
                this._breadth = item.y + item.height;
            } else {
                this._breadth = Math.max(this._breadth, item.y + item.height);
            }

            this.container.setHeight(this._breadth);
        }

        this.container.addChild(item);
        this._arranging = false;
    }

    public override setRectangle(x: number, y: number, width: number, height: number): void {
        this._resizing = int(width) !== this.width || int(height) !== this.height;
        super.setRectangle(x, y, width, height);
        this._resizing = false;
    }

    public override update(source: LayoutWindow, type: WindowEventType, related?: LayoutWindow): void {
        super.update(source, type, related);

        if (type === 'RESIZED' && source === this) {
            if (!this._scaleToFit) {
                if (this._horizontal) this.container.setHeight(this.height);
                else this.container.setWidth(this.width);
            }

            this.arrange();
        }
    }

    /** The container's events, heard before its own handling (`containerEventHandler`). */
    public containerEvent(type: WindowEventType): void {
        if (type === 'RESIZED' && this._resizeOnItemUpdate) {
            if (this._horizontal) this.setWidth(this.container.width);
            else this.setHeight(this.container.height);
        }

        if (type === 'CHILD_REMOVED' || type === 'CHILD_RELOCATED' || (type === 'CHILD_RESIZED' && !this._resizing)) this.arrange();
    }

    /** Places the visible items along the list and sizes the container to them. */
    public arrange(): void {
        if (!this._autoArrange || this._arranging) return;

        this._arranging = true;

        const items = this.container.children;

        if (this._horizontal) {
            this._length = 0;
            this._breadth = this.height;

            for (const item of items) {
                if (!item.visible) continue;

                item.setX(this._length);
                this._length += item.width + this._spacing;

                if (this._scaleToFit) this._breadth = Math.max(this._breadth, item.height + item.y);
            }

            if (items.length > 0) this._length -= this._spacing;
        } else {
            this._length = this.width;
            this._breadth = 0;

            for (const item of items) {
                if (!item.visible) continue;

                item.setY(this._breadth);
                this._breadth += item.height + this._spacing;

                if (this._scaleToFit) this._length = Math.max(this._length, item.width + item.x);
            }

            if (items.length > 0) this._breadth -= this._spacing;
        }

        this.container.setHeight(this._breadth);
        this.container.setWidth(this._length);
        this._arranging = false;
    }
}
