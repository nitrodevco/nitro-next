import type { TemplateElement } from '../templateData';
import type { WindowEventType } from './LayoutWindow';
import { LayoutWindow } from './LayoutWindow';
import type { TemplateButtonLabel, TemplateLayoutInput, TemplateRect } from './templateLayoutTypes';
import { WindowParam as P } from './WindowParam';

/**
 * `ButtonController` (`button`, `button_thick`, `button_group_*`): a `_BTN_TEXT` label centred in
 * the window layout, resized to its own rect. The button is as wide as its caption, never under
 * `width_min`: when the label resizes, `width = 0` (held by `width_min`, resize alignment keeping
 * its edge) and it expands round the label.
 *
 * `TabButtonController` (`tab_button`) instead resizes to fit its title, growing or shrinking, never
 * under its container.
 */
export class ButtonWindow extends LayoutWindow {
    private _label: LayoutWindow;
    private _skin: TemplateButtonLabel;
    private _tab: boolean;
    private _textWidth = 0;

    constructor(element: TemplateElement, rect: TemplateRect, param: number, parent: LayoutWindow | undefined, skin: TemplateButtonLabel) {
        const tab = element.tag === 'tab_button';

        super(element, { x: 0, y: 0, width: skin.width, height: skin.height }, (tab ? param : (param | P.expandToAccommodate)) >>> 0);

        this._skin = skin;
        this._tab = tab;

        if (tab) {
            const container = new LayoutWindow(undefined, { x: 0, y: 0, width: skin.width, height: skin.height }, P.parentGraphics);

            container.skinPart = true;
            this.addChild(container);
        }

        // The label is at its empty size as it is added, so a button smaller than its window layout
        // (25 high, not 28) keeps its own size.
        const label = skin.empty ?? { width: skin.width, height: skin.height };

        this._label = new LayoutWindow(undefined, { x: 0, y: 0, width: label.width, height: label.height }, (P.hCenter | P.vCenter | P.parentGraphics) >>> 0);
        this._label.skinPart = true;
        this.addChild(this._label);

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

    /** The `textWidth` of its label (`findChildByName("_BTN_TEXT")`), which code sizes a button by. */
    public override get textWidth(): number {
        return this._textWidth;
    }

    public override setCaption(caption: string, input: TemplateLayoutInput): void {
        if (!caption) return;

        const { textStyle, margins } = this._skin;
        const label: TemplateElement = { tag: 'label', x: 0, y: 0, width: 0, height: 0, vars: { text_style: textStyle }, children: [], style: this.element?.style };
        const field = input.measure(label, caption, undefined);

        if (!field) return;

        this._textWidth = field.textWidth ?? 0;

        const width = Math.floor(field.width) + margins.left + margins.right;
        const height = Math.floor(field.height) + margins.top + margins.bottom;

        if (width !== this._label.width || height > this._label.height) this._label.setRectangle(this._label.x, this._label.y, width, height);
    }

    /**
     * Runs on a child's resize, before the window's own handling: `width = 0` or
     * `resizeToAccommodateChildren`.
     */
    public override update(source: LayoutWindow, type: WindowEventType, related?: LayoutWindow): void {
        if (type === 'CHILD_RESIZED') {
            if (this._tab) this.resizeToAccommodateChildren();
            else this.setWidth(0);
        }

        super.update(source, type, related);
    }
}
