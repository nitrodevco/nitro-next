import type { TemplateElement } from '../templateData';
import { flashBool, int } from './layoutValues';
import type { WindowEventType } from './LayoutWindow';
import { LayoutWindow } from './LayoutWindow';
import type { TemplateRect } from './templateLayoutTypes';

/**
 * `SelectorListController` (`selector_list`, `tab_selector`): packs its children `spacing` apart,
 * across unless `vertical`, whatever the layout placed them at, on any child added, removed, resized
 * or moved.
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
