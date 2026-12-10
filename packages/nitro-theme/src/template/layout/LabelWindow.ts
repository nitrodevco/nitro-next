import { marginsOf, measuredTextHeight, measuredTextWidth } from './layoutText';
import { LayoutWindow } from './LayoutWindow';
import type { TemplateLayoutInput } from './templateLayoutTypes';

/** `TextLabelController`: the window takes its text field's size on every `refresh`. */
export class LabelWindow extends LayoutWindow {
    private _caption = '';
    private _input: TemplateLayoutInput | undefined;
    private _refreshing = false;

    public override setCaption(caption: string, input: TemplateLayoutInput): void {
        this._caption = caption;
        this._input = input;
        this.refresh();
    }

    public override get textWidth(): number {
        return measuredTextWidth(this.element, this._caption, this._input, undefined);
    }

    public override get textHeight(): number {
        return measuredTextHeight(this.element, this._caption, this._input, undefined);
    }

    /** `TextLabelController.refresh`. */
    public refresh(): void {
        if (this._refreshing || !this.element || !this._input || !this._caption) return;

        const field = this._input.measure(this.element, this._caption, undefined);

        if (!field) return;

        this._refreshing = true;

        const margins = marginsOf(this.element);
        const fieldWidth = Math.floor(field.width);
        const fieldHeight = Math.floor(field.height);
        const innerWidth = this.width - margins.horizontal;
        const innerHeight = this.height - margins.vertical;

        if (fieldWidth !== innerWidth) this.setRectangle(this.x, this.y, fieldWidth + margins.horizontal, fieldHeight + margins.vertical);
        if (fieldHeight > innerHeight) this.setRectangle(this.x, this.y, fieldWidth + margins.horizontal, fieldHeight + margins.vertical);

        this._refreshing = false;
    }
}
