import { marginsOf, measuredTextHeight, measuredTextWidth } from './layoutText';
import { flashBool } from './layoutValues';
import { LayoutWindow } from './LayoutWindow';
import type { TemplateLayoutInput } from './templateLayoutTypes';

/**
 * `TextController`: with an `auto_size` other than `none` the field follows the text - `left` takes
 * its width (unless it wraps) and height, `center` and `right` its height - and a resize from outside is followed by
 * one (`setRectangle` sets `autoSize` to `none` and back, which refreshes).
 */
export class TextWindow extends LayoutWindow {
    private _caption = '';
    private _input: TemplateLayoutInput | undefined;
    private _fontSize: number | undefined;
    private _refreshing = false;

    private get autoSize(): string {
        const value = this.element?.vars.auto_size;

        return typeof value === 'string' ? value : 'none';
    }

    public override setCaption(caption: string, input: TemplateLayoutInput): void {
        this._caption = caption;
        this._input = input;
        this.refreshTextImage();
    }

    public override get fontSize(): number | undefined {
        return this._fontSize;
    }

    /** `TextController.set fontSize`. */
    public override setFontSize(size: number): void {
        this._fontSize = size;
        this.refreshTextImage();
    }

    public override get textWidth(): number {
        const element = this.element;
        const wraps = !!element && flashBool(element.vars.word_wrap);

        return measuredTextWidth(element, this._caption, this._input, wraps && element ? Math.max(1, this.width - marginsOf(element).horizontal) : undefined, this._fontSize);
    }

    public override get textHeight(): number {
        const element = this.element;
        const wraps = !!element && flashBool(element.vars.word_wrap);

        return measuredTextHeight(element, this._caption, this._input, wraps && element ? Math.max(1, this.width - marginsOf(element).horizontal) : undefined, this._fontSize);
    }

    public override setRectangle(x: number, y: number, width: number, height: number): void {
        super.setRectangle(x, y, width, height);

        if (!this._refreshing && this.autoSize !== 'none') this.refreshTextImage();
    }

    /** `TextController.refreshTextImage`. */
    public refreshTextImage(): void {
        const autoSize = this.autoSize;

        if (this._refreshing || !this.element || !this._input || !this._caption || autoSize === 'none') return;

        const margins = marginsOf(this.element);
        const wraps = flashBool(this.element.vars.word_wrap);
        const field = this._input.measure(this.element, this._caption, wraps ? Math.max(1, this.width - margins.horizontal) : undefined, this._fontSize);

        if (!field) return;

        this._refreshing = true;

        const innerWidth = this.width - margins.horizontal;
        const innerHeight = this.height - margins.vertical;
        // A word-wrapped `TextField` keeps its width under `autoSize`, only its height follows the text.
        const fieldWidth = wraps ? innerWidth : Math.floor(field.width);
        const fieldHeight = Math.floor(field.height);

        if (fieldWidth !== innerWidth && autoSize === 'left') this.setRectangle(this.x, this.y, fieldWidth + margins.horizontal, fieldHeight + margins.vertical);
        if (fieldHeight !== innerHeight) this.setHeight(fieldHeight + margins.vertical);

        this._refreshing = false;
    }
}
