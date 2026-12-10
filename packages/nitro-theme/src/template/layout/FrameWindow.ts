import type { TemplateElement } from '../templateData';
import { LayoutWindow } from './LayoutWindow';
import type { TemplateRect } from './templateLayoutTypes';
import { WindowParam as P } from './WindowParam';

/**
 * `FrameController` (and `BubbleController`, which extends it): its XML children go into its
 * content area, which stretches with it - and whose own change of size is the frame's
 * (`reflect_resize_to_parent`), so a child growing its content area grows the frame. Every frame and
 * bubble window layout of the client gives its `content_area` those same params.
 */
export class FrameWindow extends LayoutWindow {
    public readonly content: LayoutWindow;

    constructor(element: TemplateElement, rect: TemplateRect, param: number, parent?: LayoutWindow) {
        super(element, rect, param, parent);

        const [ left, top, right, bottom ] = element.margins ?? [ 0, 0, 0, 0 ];

        this.content = new LayoutWindow(undefined, { x: left, y: top, width: this.width - left - right, height: this.height - top - bottom }, (P.hStretch | P.vStretch | P.parentGraphics | P.reflect) >>> 0, this);
        this.content.frameContent = true;
    }

    public override push(child: LayoutWindow): void {
        this.content.push(child);
    }
}
