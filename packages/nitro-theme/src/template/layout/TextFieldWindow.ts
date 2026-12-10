import { measuredTextHeight, measuredTextWidth } from './layoutText';
import { flashBool } from './layoutValues';
import { LayoutWindow } from './LayoutWindow';
import type { TemplateLayoutInput } from './templateLayoutTypes';

/**
 * `TextFieldController`: the window is its text field, with no margins. With an `auto_size` other than
 * `none` the field follows the text as a Flash `TextField` does - unwrapped, its width and height,
 * keeping its left edge, centre or right edge as `auto_size` names; wrapped, its height - and the
 * window takes the field's rect (`refreshAutoSize`, `refreshTextImage`). A resize from outside sets the
 * field's size, which it then fits to its text again.
 */
export class TextFieldWindow extends LayoutWindow {
    private _caption = '';
    private _input: TemplateLayoutInput | undefined;
    private _refreshing = false;

    private get autoSize(): string {
        const value = this.element?.vars.auto_size;

        return typeof value === 'string' ? value : 'none';
    }

    private get wraps(): boolean {
        return !!this.element && flashBool(this.element.vars.word_wrap);
    }

    public override setCaption(caption: string, input: TemplateLayoutInput): void {
        this._caption = caption;
        this._input = input;
        this.refreshTextImage();
    }

    public override get textWidth(): number {
        return measuredTextWidth(this.element, this._caption, this._input, this.wraps ? Math.max(1, this.width) : undefined);
    }

    public override get textHeight(): number {
        return measuredTextHeight(this.element, this._caption, this._input, this.wraps ? Math.max(1, this.width) : undefined);
    }

    public override setRectangle(x: number, y: number, width: number, height: number): void {
        super.setRectangle(x, y, width, height);

        if (!this._refreshing && this.autoSize !== 'none') this.refreshTextImage();
    }

    /** The field fitted to its text, the window to the field. */
    public refreshTextImage(): void {
        const autoSize = this.autoSize;

        if (this._refreshing || !this.element || !this._input || !this._caption || autoSize === 'none') return;

        const wraps = this.wraps;
        const field = this._input.measure(this.element, this._caption, wraps ? Math.max(1, this.width) : undefined);

        if (!field) return;

        const width = wraps ? this.width : Math.floor(field.width);
        const height = Math.floor(field.height);

        if (width === this.width && height === this.height) return;

        // An unwrapped field keeps the edge, or the centre, its `autoSize` names.
        const shift = wraps ? 0 : autoSize === 'center' ? (this.width - width) / 2 : autoSize === 'right' ? this.width - width : 0;

        this._refreshing = true;
        this.setRectangle(this.x + shift, this.y, width, height);
        this._refreshing = false;
    }
}
