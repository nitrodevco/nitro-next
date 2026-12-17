import type { TemplateElement } from '../templateData';
import type { WindowEventType } from './LayoutWindow';
import { LayoutWindow } from './LayoutWindow';
import type { TemplateButtonLabel, TemplateLayoutInput, TemplateRect } from './templateLayoutTypes';
import { WindowParam as P } from './WindowParam';

/**
 * `ButtonController` (`button`, `button_thick`, and `SelectableButtonController`'s `button_group_*`): built
 * from its window layout - a `_BTN_TEXT` label centred in it, made at the layout's size and then
 * resized to its own rect - and always expanding to accommodate its children. The label is sized to
 * an empty field and its margins as it is built (`TemplateButtonLabel.empty`), before the button
 * takes its own rect. Its caption goes to the
 * label, which takes its text's size (`TextLabelController.refresh`); on the label's `WE_CHILD_RESIZED`
 * the button sets `width = 0` - its `width_min` holding it, its resize alignment keeping the edge it
 * names - and then expands round the label. A button is as wide as its caption, never under its
 * `width_min`.
 *
 * `TabButtonController` (`tab_button`): its layout's `TAB_BUTTON_TITLE` label beside a container at
 * the layout's size; on a child resized it resizes to accommodate its children
 * (`resizeToAccommodateChildren`) - growing or shrinking round the title, never under the container.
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

        // Already its empty size as it is added, so a button made smaller than its window layout
        // (25 high where the layout is 28) keeps its own size round a label that fits in it.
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

    /** `ButtonController.caption`: the label's caption, which it lays out as `TextLabelController.refresh` does. */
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
     * On a child resized, before the window's own handling: `ButtonController.update`'s `width = 0`, or
     * `TabButtonController.update`'s `resizeToAccommodateChildren`.
     */
    public override update(source: LayoutWindow, type: WindowEventType, related?: LayoutWindow): void {
        if (type === 'CHILD_RESIZED') {
            if (this._tab) this.resizeToAccommodateChildren();
            else this.setWidth(0);
        }

        super.update(source, type, related);
    }
}
