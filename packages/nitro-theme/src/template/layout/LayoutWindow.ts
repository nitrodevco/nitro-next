import type { TemplateElement } from '../templateData';
import { int } from './layoutValues';
import type { TemplateLayoutInput, TemplateRect } from './templateLayoutTypes';
import { WindowParam as P } from './WindowParam';

/** The window events that move and size windows (`WindowEvent`'s, without the "pre" ones). */
export type WindowEventType = 'RESIZED' | 'RELOCATED' | 'PARENT_ADDED' | 'PARENT_RESIZED' | 'CHILD_ADDED' | 'CHILD_REMOVED' | 'CHILD_RESIZED' | 'CHILD_RELOCATED';

/** The window types that have an `iterator` - `ContainerController` and those built on it. */
const ITERABLE_TAGS = new Set([
    'background',
    'border',
    'boxsizer',
    'bubble',
    'container',
    'container_button',
    'droplist',
    'droplist_item',
    'frame',
    'header',
    'itemlist',
    'itemlist_horizontal',
    'itemlist_vertical',
    'itemgrid',
    'itemgrid_horizontal',
    'itemgrid_vertical',
    'region',
    'scrollable_itemlist_vertical',
    'scrollable_itemgrid_vertical',
    'selector',
    'selector_list',
    'tab_container_button',
    'tab_content',
    'tab_context',
    'tab_selector',
    'widget',
]);

/** `WindowController`: a window's rect, its parent and children, and the events that move them. */
export class LayoutWindow {
    public x: number;
    public y: number;
    public width: number;
    public height: number;
    /** `_previousRect`: the rect before the last move or resize. */
    public previous: TemplateRect;
    /** The parent's rect a relative scale measures its change from (`updateScaleRelativeToParent`'s, obfuscated in the AS3). */
    public parentRect: TemplateRect = { x: 0, y: 0, width: 0, height: 0 };
    public param: number;
    /** `_hCenterRem2`: the pixel an `on_resize_align_center` resize could not split, owed to the next one. */
    public hCenterRemainder = 0;
    public parent: LayoutWindow | undefined;
    public children: LayoutWindow[] = [];
    public visible = true;
    public minWidth = -Infinity;
    public maxWidth = Infinity;
    public minHeight = -Infinity;
    public maxHeight = Infinity;
    public readonly element: TemplateElement | undefined;
    /** A frame's content area: the `Frame` component places its children in it, so a rect is given within it. */
    public frameContent = false;
    /** A part of a composite window's window layout (a scrollable list's `_ITEMLIST`): no element of the template. */
    public skinPart = false;
    /** A scrollable window's content: its items' rects are given within it, which the renderer scrolls. */
    public scrollContent = false;

    /**
     * The constructor with a parent sets `_parent` first, so the `addChild` it makes finds the
     * parent already set and no `WE_PARENT_ADDED` follows - only the parent's
     * `WE_CHILD_ADDED`.
     */
    constructor(element: TemplateElement | undefined, rect: TemplateRect, param: number, parent?: LayoutWindow) {
        this.element = element;
        this.x = int(rect.x);
        this.y = int(rect.y);
        this.width = int(rect.width);
        this.height = int(rect.height);
        this.previous = { x: this.x, y: this.y, width: this.width, height: this.height };
        this.param = param;

        if (parent) {
            this.parent = parent;
            parent.addChild(this);
        }
    }

    /** Whether the type has an `iterator` (`ContainerController` and its kin): its XML children are pushed onto it. */
    public get iterable(): boolean {
        return !!this.element && ITERABLE_TAGS.has(this.element.tag);
    }

    public get rect(): TemplateRect {
        return { x: this.x, y: this.y, width: this.width, height: this.height };
    }

    /** `testParamFlag(flag, mask)`: every bit of `flag` set - within `mask`, exactly `flag`. */
    public testParam(flag: number, mask = 0): boolean {
        return mask > 0 ? ((this.param & mask) ^ flag) === 0 : (this.param & flag) === flag;
    }

    public setParamFlag(flag: number, on: boolean): void {
        this.param = (on ? (this.param | flag) : (this.param & ~flag)) >>> 0;
    }

    /** `ContainerIterator`: an XML child pushed onto this window - added as its child. */
    public push(child: LayoutWindow): void {
        this.addChildAt(child, this.children.length);
    }

    public addChild(child: LayoutWindow): LayoutWindow {
        return this.addChildAt(child, this.children.length);
    }

    public addChildAt(child: LayoutWindow, index: number): LayoutWindow {
        if (child.parent) child.parent.removeChild(child);

        this.children.splice(index, 0, child);
        child.setParent(this);
        this.update(this, 'CHILD_ADDED', child);

        return child;
    }

    public removeChild(child: LayoutWindow): LayoutWindow | undefined {
        const index = this.children.indexOf(child);

        if (index < 0) return undefined;

        this.children.splice(index, 1);
        child.setParent(undefined);
        this.update(this, 'CHILD_REMOVED', child);

        return child;
    }

    /** `set parent`: a new parent is remembered with its rect, and the window hears it was added. */
    public setParent(parent: LayoutWindow | undefined): void {
        if (this.parent === parent) return;

        this.parent = parent;

        if (parent) {
            this.parentRect = parent.rect;
            this.previous = this.rect;
            this.update(this, 'PARENT_ADDED');
        } else {
            this.parentRect = { x: 0, y: 0, width: 0, height: 0 };
        }
    }

    public setX(x: number): void {
        if (int(x) !== this.x) this.setRectangle(x, this.y, this.width, this.height);
    }

    public setY(y: number): void {
        if (int(y) !== this.y) this.setRectangle(this.x, y, this.width, this.height);
    }

    public setWidth(width: number): void {
        if (int(width) !== this.width) this.setRectangle(this.x, this.y, width, this.height);
    }

    public setHeight(height: number): void {
        if (int(height) !== this.height) this.setRectangle(this.x, this.y, this.width, height);
    }

    public offset(dx: number, dy: number): void {
        this.setRectangle(this.x + dx, this.y + dy, this.width, this.height);
    }

    /** `WindowRectLimits.limit`: the window's size clamped to its limits. */
    public limit(): void {
        if (this.width < this.minWidth) this.setWidth(this.minWidth);
        else if (this.width > this.maxWidth) this.setWidth(this.maxWidth);

        if (this.height < this.minHeight) this.setHeight(this.minHeight);
        else if (this.height > this.maxHeight) this.setHeight(this.maxHeight);
    }

    /**
     * `WindowController.setRectangle`: the limits; then, when the size changes and the position does
     * not, the `on_resize_align_*` params keeping the edge they name; then `bound_to_parent_rect`;
     * then the move and resize, and their events.
     */
    public setRectangle(x: number, y: number, width: number, height: number): void {
        x = int(x);
        y = int(y);
        width = int(width);
        height = int(height);
        height = Math.min(this.maxHeight, Math.max(this.minHeight, height));
        width = Math.min(this.maxWidth, Math.max(this.minWidth, width));

        const xChanged = x !== this.x;
        const widthChanged = width !== this.width;
        let moved = x !== this.x || y !== this.y;
        let resized = widthChanged || height !== this.height;
        let remainder = this.hCenterRemainder;
        let centred = false;
        let centredX = x;

        if (resized && !moved) {
            const alignH = this.param & P.alignCenter;
            const alignV = this.param & P.alignMiddle;

            if (widthChanged) {
                if (alignH === P.alignCenter) {
                    // The odd pixel a centring leaves is kept for the next one, so a shrink and a
                    // grow back put the window where it was.
                    const delta = remainder - (width - this.width);
                    const half = int(delta / 2);

                    x += half;
                    remainder = delta - (half * 2);
                    centred = true;
                    centredX = x;
                    moved = x !== this.x || y !== this.y;
                } else if (alignH === P.alignRight) {
                    x = x - (width - this.width);
                    moved = true;
                }
            }

            if (alignV === P.alignMiddle) {
                y = int(y - ((height - this.height) / 2));
                moved = true;
            } else if (alignV === P.alignBottom) {
                y = y - (height - this.height);
                moved = true;
            }
        }

        if (this.testParam(P.boundToParent) && this.parent) {
            x = x < 0 ? 0 : x;
            y = y < 0 ? 0 : y;

            if (moved) {
                x -= (x + width) > this.parent.width ? (x + width) - this.parent.width : 0;
                y -= (y + height) > this.parent.height ? (y + height) - this.parent.height : 0;
                moved = x !== this.x || y !== this.y;
            } else {
                width -= (x + width) > this.parent.width ? (x + width) - this.parent.width : 0;
                height -= (y + height) > this.parent.height ? (y + height) - this.parent.height : 0;
                resized = width !== this.width || height !== this.height;
            }
        }

        if (!moved && !resized) return;

        if (xChanged) this.hCenterRemainder = 0;
        else if (widthChanged && resized) this.hCenterRemainder = (centred && (!moved || x === centredX)) ? remainder : 0;

        if (moved) {
            this.previous = this.rect;
            this.x = x;
            this.y = y;
        }

        if (resized) {
            this.previous = { ...this.previous, width: this.width, height: this.height };
            this.width = width;
            this.height = height;
        }

        if (moved) this.update(this, 'RELOCATED');
        if (resized) this.update(this, 'RESIZED');
    }

    /** `WindowController.update`: the events that move and size windows. */
    public update(source: LayoutWindow, type: WindowEventType, related?: LayoutWindow): void {
        switch (type) {
            case 'RESIZED': {
                if (source !== this) return;

                for (const child of [ ...this.children ]) child.update(this, 'PARENT_RESIZED');

                if (this.testParam(P.hCenter, P.hCenter) || this.testParam(P.vCenter, P.vCenter)) this.relativeScale();

                if (this.parent) {
                    const saved = this.param;

                    this.param = (this.param & ~(P.hCenter | P.vCenter)) >>> 0;

                    if (this.testParam(P.reflectH)) this.parent.setWidth(this.parent.width + (this.width - this.previous.width));
                    if (this.testParam(P.reflectV)) this.parent.setHeight(this.parent.height + (this.height - this.previous.height));

                    this.param = saved;
                    this.parent.update(this, 'CHILD_RESIZED', this);
                }

                return;
            }
            case 'RELOCATED':
                if (source === this && this.parent) this.parent.update(this, 'CHILD_RELOCATED', this);

                return;
            case 'PARENT_ADDED':
                if (this.testParam(P.hCenter, P.hCenter) || this.testParam(P.vCenter, P.vCenter)) this.relativeScale();

                return;
            case 'PARENT_RESIZED':
                if (this.parent) this.parentRect = { ...this.parent.previous };

                this.relativeScale();

                // The parent's change is followed once: a later resize of this window's own centres it
                // again (`RESIZED`) without moving or stretching it by the same change a second time - an
                // alert's button list, centred and moved down by its grown text, then losing its buttons.
                if (this.parent) this.parentRect = this.parent.rect;

                return;
            case 'CHILD_ADDED':
            case 'CHILD_RESIZED':
            case 'CHILD_RELOCATED':
                if (this.testParam(P.resizeToAccommodate)) this.resizeToAccommodateChildren();
                else if (this.testParam(P.expandToAccommodate) && related) this.expandToAccommodate(related);

                return;
            case 'CHILD_REMOVED':
                if (this.testParam(P.resizeToAccommodate)) this.resizeToAccommodateChildren();
        }
    }

    /**
     * `WindowController.updateScaleRelativeToParent`: a window following its parent's change of size since
     * `parentRect` - moved or stretched by it, or centred in the parent - with the centring and
     * reflect params cleared for the `setRectangle` it makes; or, with no relative scale, kept
     * inside a parent it is bound to.
     */
    public relativeScale(): void {
        if (!this.parent) return;

        const horizontal = !this.testParam(0, P.hCenter);
        const vertical = !this.testParam(0, P.vCenter);
        let { x, y, width, height } = this;

        if (horizontal || vertical) {
            if (horizontal) {
                const change = this.parent.width - this.parentRect.width;
                const scale = this.param & P.hCenter;

                if (scale === P.hStretch) width += change;
                else if (scale === P.hMove) x += change;
                else if (scale === P.hCenter) x = (this.parent.width < width && this.testParam(P.parentGraphics)) ? 0 : Math.floor(this.parent.width / 2) - Math.floor(width / 2);
            }

            if (vertical) {
                const change = this.parent.height - this.parentRect.height;
                const scale = this.param & P.vCenter;

                if (scale === P.vStretch) height += change;
                else if (scale === P.vMove) y += change;
                else if (scale === P.vCenter) y = (this.parent.height < height && this.testParam(P.parentGraphics)) ? 0 : Math.floor(this.parent.height / 2) - Math.floor(height / 2);
            }

            const saved = this.param;

            this.param = (this.param & ~(P.reflect | P.hCenter | P.vCenter)) >>> 0;
            this.setRectangle(x, y, width, height);
            this.param = saved;

            return;
        }

        if (this.testParam(P.boundToParent)) {
            x = x < 0 ? 0 : x;
            y = y < 0 ? 0 : y;
            x -= (x + width) > this.parent.width ? (x + width) - this.parent.width : 0;
            y -= (y + height) > this.parent.height ? (y + height) - this.parent.height : 0;
            width -= (x + width) > this.parent.width ? (x + width) - this.parent.width : 0;
            height -= (y + height) > this.parent.height ? (y + height) - this.parent.height : 0;

            if (x !== this.x || y !== this.y || width !== this.width || height !== this.height) {
                const saved = this.param;

                this.param = (this.param & ~(P.reflect | P.hCenter | P.vCenter)) >>> 0;
                this.setRectangle(x, y, width, height);
                this.param = saved;
            }
        }
    }

    /**
     * `WindowController.resizeToAccommodateChildren` (`resize_to_accommodate_children`): the window takes its
     * children's extent from its own origin - growing or shrinking - moved by any child left or above
     * it, the children offset back, their centring held off meanwhile. Only the children that show
     * count (`scaleToAccommodateChildren`'s `visible` checks): a hidden button takes no room.
     */
    public resizeToAccommodateChildren(): void {
        if (!this.children.length) return;

        let left = 0;
        let top = 0;
        let right = 0;
        let bottom = 0;
        let changed = false;

        for (const child of this.children) {
            if (child.visible && (child.x < left)) {
                right -= child.x - left;
                left = child.x;
                changed = true;
            }

            if (child.visible && (child.x + child.width > right)) {
                right = child.x + child.width;
                changed = true;
            }

            if (child.visible && (child.y < top)) {
                bottom -= child.y - top;
                top = child.y;
                changed = true;
            }

            if (child.visible && (child.y + child.height > bottom)) {
                bottom = child.y + child.height;
                changed = true;
            }
        }

        if (!changed) return;

        const own = this.param & (P.expandToAccommodate | P.resizeToAccommodate);
        const centring = this.children.map((child) => {
            const bits = child.param & (P.hCenter | P.vCenter);

            child.setParamFlag(bits, false);

            return bits;
        });

        if (own) this.setParamFlag(own, false);

        this.setRectangle(this.x + left, this.y + top, right, bottom);

        for (const [ index, child ] of [ ...this.children ].entries()) {
            child.offset(-left, -top);
            child.setParamFlag(centring[index] ?? 0, true);
        }

        if (own) this.setParamFlag(own, true);
    }

    /**
     * The static `WindowController.resizeToAccommodateChildren`: the window as wide and as high as its
     * shown children's right and bottom edges reach from its own origin - growing or shrinking, never
     * moved - its own accommodate params held off meanwhile.
     */
    public sizeToChildren(): void {
        let right = Number.MIN_SAFE_INTEGER;
        let bottom = Number.MIN_SAFE_INTEGER;
        let changed = false;

        for (const child of this.children) {
            if (child.visible && ((child.x + child.width) > right)) {
                right = child.x + child.width;
                changed = true;
            }

            if (child.visible && ((child.y + child.height) > bottom)) {
                bottom = child.y + child.height;
                changed = true;
            }
        }

        if (!changed) return;

        const own = this.param & (P.expandToAccommodate | P.resizeToAccommodate);

        if (own) this.setParamFlag(own, false);

        this.setWidth(right);
        this.setHeight(bottom);

        if (own) this.setParamFlag(own, true);
    }

    /**
     * `FrameController.resizeToFitContent`: the frame's content area sized to its children
     * (`sizeToChildren`), which the content's reflect params pass on to the frame, within its limits.
     */
    public resizeToFitContent(): void {
        this.children.find(child => child.frameContent)?.sizeToChildren();
    }

    /**
     * `WindowController.expandToAccommodateChild` (`expand_to_accommodate_children`): the window grows - never
     * shrinks - to take in `child`, moved by any part of it left or above, the children offset back.
     */
    public expandToAccommodate(child: LayoutWindow): void {
        let dx = 0;
        let dy = 0;
        let width = this.width;
        let height = this.height;
        let changed = false;

        if (child.x < 0) {
            dx = child.x;
            width -= dx;
            child.x = 0;
            changed = true;
        }

        if (child.x + child.width > width) {
            width = child.x + child.width;
            changed = true;
        }

        if (child.y < 0) {
            dy = child.y;
            height -= dy;
            child.y = 0;
            changed = true;
        }

        if (child.y + child.height > height) {
            height = child.y + child.height;
            changed = true;
        }

        if (!changed) return;

        const own = this.param & (P.expandToAccommodate | P.resizeToAccommodate);

        if (own) this.setParamFlag(own, false);

        this.setRectangle(this.x + dx, this.y + dy, width, height);

        if (dx !== 0 || dy !== 0) {
            for (const other of [ ...this.children ]) {
                if (other !== child) other.offset(-dx, -dy);
            }
        }

        if (own) this.setParamFlag(own, true);
    }

    /** `ITextWindow.textWidth`: the width of a text window's text; 0 for any other window. */
    public get textWidth(): number {
        return 0;
    }

    /**
     * `IItemListWindow.scrollableRegion`: the extent of a list's items - its inner container, which it
     * sizes to the items it places. Any other window's is its own size.
     */
    public get scrollableRegion(): { width: number; height: number } {
        return { width: this.width, height: this.height };
    }

    /** `ITextWindow.textHeight`: the height of a text window's text; 0 for any other window. */
    public get textHeight(): number {
        return 0;
    }

    /** A caption set on the window (`WindowController.caption`): the text controllers lay theirs out. */
    public setCaption(_caption: string, _input: TemplateLayoutInput): void {}

    /** The font size `setFontSize` gave a text; `undefined` while it has its layout's. */
    public get fontSize(): number | undefined {
        return undefined;
    }

    /**
     * `ITextWindow.fontSize` as code sets it after the text is built: the text is measured, and drawn,
     * at that size. Nothing for any other window.
     */
    public setFontSize(_size: number): void {}

    /**
     * `IBoxSizerWindow.setAutoRearrange`: whether a box sizer lays its children out again as they
     * change. Off, its children stay where its code puts them; on again, it lays them out at once.
     * Nothing for any other window.
     */
    public setAutoRearrange(_on: boolean): void {}

    /**
     * `IItemListWindow.spacing` as code sets it after the list is built: a new gap arranges the list
     * again at once. Nothing for any other window.
     */
    public setSpacing(_spacing: number): void {}

    /** `IItemListWindow.spacing` read back: the gap between a list's items. 0 for any other window. */
    public getSpacing(): number {
        return 0;
    }

    /** `IItemListWindow`'s items, for code that sizes them once the list is filled. None for any other window. */
    public get listItems(): readonly LayoutWindow[] {
        return [];
    }

    /** `IScrollableListWindow.isScrollBarVisible`: a scrollable list's items do not fit. False for any other window. */
    public get isScrollBarVisible(): boolean {
        return false;
    }

    /** `IItemListWindow.arrangeListItems`: the list arranged again. Nothing for any other window. */
    public arrangeListItems(): void {}
}
