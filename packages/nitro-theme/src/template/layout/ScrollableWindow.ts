import type { TemplateElement } from '../templateData';
import { GridWindow } from './GridWindow';
import { flashBool, int } from './layoutValues';
import type { WindowEventType } from './LayoutWindow';
import { LayoutWindow } from './LayoutWindow';
import { ListWindow } from './ListWindow';
import type { CreateLayoutWindow, SkinTemplate, TemplateLayoutInput, TemplateRect } from './templateLayoutTypes';
import { templateParamBits, WindowParam as P } from './WindowParam';

/**
 * `ScrollableItemListWindow` / `ScrollableItemGridWindow`: an inner list (`_ITEMLIST` / `_ITEMGRID`)
 * and a `_SCROLLBAR` built at the window layout's (`skin`) size, then resized to its own rect. XML
 * children go into the inner list. The scrollbar hides while the items fit, giving the list the full
 * width.
 */
export class ScrollableWindow extends LayoutWindow {
    private _list: ListWindow | undefined;
    private _scrollbar: LayoutWindow | undefined;

    constructor(element: TemplateElement, rect: TemplateRect, param: number, parent: LayoutWindow | undefined, skin: SkinTemplate, input: TemplateLayoutInput, create: CreateLayoutWindow) {
        // Built at the window layout's size, with its parts.
        super(element, { x: 0, y: 0, width: skin.width, height: skin.height }, param);

        for (const part of skin.elements) {
            const window = create(part, { x: part.x, y: part.y, width: part.width, height: part.height }, templateParamBits(part), undefined, input);

            window.skinPart = true;
            this.addChild(window);

            if (window instanceof ListWindow && (part.tags?.includes('_ITEMLIST') || part.tags?.includes('_ITEMGRID'))) {
                this._list = window;
                window.container.scrollContent = true;

                // The layout's (or code's) `spacing` is the inner list's.
                const spacing = input.spacingOf?.(element) ?? (typeof element.vars.spacing === 'number' ? int(element.vars.spacing) : undefined);

                if (spacing !== undefined) window.spacing = spacing;

                // `scale_to_fit_items` is handed on too. The other forwarded keys
                // (`resize_on_item_update`, `inverse_resize_on_item_update`, `auto_arrange_items`)
                // are set on no scrollable list in the client's layouts.
                if (element.vars.scale_to_fit_items !== undefined) window.scaleToFitItems = flashBool(element.vars.scale_to_fit_items);

                // `verticalSpacing` goes on to the grid.
                const verticalSpacing = input.verticalSpacingOf?.(element);

                if ((verticalSpacing !== undefined) && (window instanceof GridWindow)) window.verticalSpacing = verticalSpacing;
            }
            if (part.tags?.includes('_SCROLLBAR')) this._scrollbar = window;
        }

        // Then its own rect, with the reflect params held off; that is also its previous rect.
        const saved = this.param;

        this.param = (this.param & ~P.reflect) >>> 0;
        this.setRectangle(rect.x, rect.y, rect.width, rect.height);
        this.param = saved;
        this.previous = this.rect;

        // Set by the window's code before it adds items, so they go into the list at its final width
        // rather than being narrowed later.
        this.autoHideScrollBar = input.autoHideScrollBarOf?.(element) ?? true;

        // With nothing to scroll the scrollbar is disabled, so hidden.
        this.updateScrollbar();

        if (parent) {
            this.parent = parent;
            parent.addChild(this);
        }
    }

    public get list(): ListWindow | undefined {
        return this._list;
    }

    public get scrollbar(): LayoutWindow | undefined {
        return this._scrollbar;
    }

    public override get listItems(): readonly LayoutWindow[] {
        return this._list?.listItems ?? [];
    }

    public override setSpacing(spacing: number): void {
        this._list?.setSpacing(spacing);
        this.updateScrollbar();
    }

    public override getSpacing(): number {
        return this._list?.getSpacing() ?? 0;
    }

    public override get isScrollBarVisible(): boolean {
        return this._scrollbar?.visible ?? false;
    }

    public override push(child: LayoutWindow): void {
        if (this._list) this._list.push(child);
        else super.push(child);

        this.updateScrollbar();
    }

    /** After a resize the list has re-arranged, so the scrollbar is checked again. */
    public override update(source: LayoutWindow, type: WindowEventType, related?: LayoutWindow): void {
        super.update(source, type, related);

        if (type === 'RESIZED' && source === this) this.updateScrollbar();
    }

    /** `autoHideScrollBar`: off, the scrollbar keeps its width while the items fit, drawn disabled. */
    public autoHideScrollBar = true;

    /** The scrollbar is enabled while the list's content is taller than the list. */
    public updateScrollbar(): void {
        const list = this._list;
        const scrollbar = this._scrollbar;

        if (!list || !scrollbar) return;

        const overflows = !this.autoHideScrollBar || list.container.height > list.height;
        // A list widens into the hidden scrollbar's place; a grid keeps its layout width.
        const resizesList = !(list instanceof GridWindow);

        if (overflows && !scrollbar.visible) {
            scrollbar.visible = true;
            if (resizesList) list.setWidth(this.width - scrollbar.width);
        } else if (!overflows && scrollbar.visible) {
            scrollbar.visible = false;
            if (resizesList) list.setWidth(this.width);
        }
    }
}
