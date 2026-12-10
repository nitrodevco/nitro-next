import type { TemplateElement } from '../templateData';
import { LayoutWindow } from './LayoutWindow';
import type { CreateLayoutWindow, SkinTemplate, TemplateLayoutInput, TemplateRect } from './templateLayoutTypes';
import { templateParamBits, WindowParam as P } from './WindowParam';

/**
 * `TabContextController`: built from its window layout (`skin`) - a `_SELECTOR` the buttons go in and
 * a `_CONTENT` under it, made at the layout's size and then resized to its own rect, which stretches
 * them by their params. Its XML children go onto the selector (`iterator` is `selector.iterator`),
 * which packs them from its own inset, not the context's edge.
 */
export class TabContextWindow extends LayoutWindow {
    private _selector: LayoutWindow | undefined;

    constructor(element: TemplateElement, rect: TemplateRect, param: number, parent: LayoutWindow | undefined, skin: SkinTemplate, input: TemplateLayoutInput, create: CreateLayoutWindow) {
        super(element, { x: 0, y: 0, width: skin.width, height: skin.height }, param);

        for (const part of skin.elements) {
            const window = create(part, { x: part.x, y: part.y, width: part.width, height: part.height }, templateParamBits(part), undefined, input);

            window.skinPart = true;
            this.addChild(window);

            if (part.tags?.includes('_SELECTOR')) this._selector = window;
        }

        const saved = this.param;

        this.param = (this.param & ~P.reflect) >>> 0;
        this.setRectangle(rect.x, rect.y, rect.width, rect.height);
        this.param = saved;
        this.previous = this.rect;

        if (parent) {
            this.parent = parent;
            parent.addChild(this);
        }
    }

    public override push(child: LayoutWindow): void {
        if (this._selector) this._selector.addChild(child);
        else super.push(child);
    }
}
