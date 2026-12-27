import type { TemplateElement } from '../templateData';
import { LayoutWindow } from './LayoutWindow';
import type { TemplateRect } from './templateLayoutTypes';
import { WindowParam as P } from './WindowParam';

/**
 * `FrameController` and `BubbleController`: XML children go into the content area, which stretches
 * with the frame and reflects its size to it (`reflect_resize_to_parent`), so a growing child grows
 * the frame.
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
