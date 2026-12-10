import type { TemplateElement } from '../templateData';
import { flashBool, int } from './layoutValues';
import type { WindowEventType } from './LayoutWindow';
import { LayoutWindow } from './LayoutWindow';
import type { TemplateRect } from './templateLayoutTypes';

/**
 * `SelectorListController` (`selector_list`, a tab context's `tab_selector`): on a child added,
 * removed, resized or moved, every child is packed along it - `spacing` apart, across unless `vertical` -
 * whatever the layout placed it at.
 */
export class SelectorListWindow extends LayoutWindow {
    private readonly _spacing: number;
    private readonly _vertical: boolean;
    private _packing = false;

    constructor(element: TemplateElement, rect: TemplateRect, param: number, parent?: LayoutWindow) {
        super(element, rect, param, parent);
        this._spacing = typeof element.vars.spacing === 'number' ? int(element.vars.spacing) : 0;
        this._vertical = flashBool(element.vars.vertical);
    }

    public override update(source: LayoutWindow, type: WindowEventType, related?: LayoutWindow): void {
        if (type === 'CHILD_ADDED' || type === 'CHILD_REMOVED' || type === 'CHILD_RESIZED' || type === 'CHILD_RELOCATED') this.pack();

        super.update(source, type, related);
    }

    /** `updateSelectableRegion`. */
    private pack(): void {
        if (this._packing) return;

        this._packing = true;

        let offset = 0;

        for (const child of this.children) {
            if (this._vertical) {
                child.setY(offset);
                offset += child.height + this._spacing;
            } else {
                child.setX(offset);
                offset += child.width + this._spacing;
            }
        }

        this._packing = false;
    }
}
