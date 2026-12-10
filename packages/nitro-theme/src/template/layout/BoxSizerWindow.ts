import type { TemplateElement } from '../templateData';
import { flashBool, int } from './layoutValues';
import type { WindowEventType } from './LayoutWindow';
import { LayoutWindow } from './LayoutWindow';
import type { TemplateRect } from './templateLayoutTypes';

/**
 * `BoxSizerController` (`boxsizer`): on a child added, removed, moved or resized, a child shown or hidden,
 * or itself resized, its visible children are laid along it - across, or down when `vertical` - the
 * first `padding_horizontal` / `padding_vertical` in, each next `spacing` after the last, all at the
 * padding across. A child tagged `relative(n)` takes n shares of the length the others leave. Then the
 * window's own handling: the layouts' boxes resize to accommodate what they hold.
 */
export class BoxSizerWindow extends LayoutWindow {
    private readonly _spacing: number;
    private readonly _horizontalPadding: number;
    private readonly _verticalPadding: number;
    private readonly _vertical: boolean;
    private _autoRearrange = true;

    constructor(element: TemplateElement, rect: TemplateRect, param: number, parent?: LayoutWindow) {
        super(element, rect, param, parent);

        const own = (key: string, fallback: number) => (element.vars[key] !== undefined && Number.isFinite(Number(element.vars[key])) ? int(Number(element.vars[key])) : fallback);

        this._spacing = own('spacing', 5);
        this._horizontalPadding = own('padding_horizontal', 8);
        this._verticalPadding = own('padding_vertical', 8);
        this._vertical = flashBool(element.vars.vertical);
        this.arrange();
    }

    public override update(source: LayoutWindow, type: WindowEventType, related?: LayoutWindow): void {
        if (this._autoRearrange && (type === 'CHILD_RELOCATED' || type === 'CHILD_REMOVED' || type === 'CHILD_ADDED' || type === 'CHILD_RESIZED' || type === 'RESIZED')) this.arrange();

        super.update(source, type, related);
    }

    public override setAutoRearrange(on: boolean): void {
        this._autoRearrange = on;

        if (on) this.arrange();
    }

    /** `getRelativeValue`: the n of a `relative(n)` tag - the last one, at least 0 - else 0. */
    private static share(child: LayoutWindow): number {
        let share = 0;

        for (const tag of child.element?.tags ?? []) {
            if (tag.includes('relative')) share = Math.max(0, int(Number(tag.slice(tag.indexOf('(') + 1, tag.indexOf(')'))) || 0));
        }

        return share;
    }

    /** `BoxSizerController.arrangeChildren`. */
    public arrange(): void {
        // A field initialiser has not run while the constructor's `super` raises events.
        if (this._spacing === undefined) return;

        const visible = this.children.filter(child => child.visible);
        const shares = visible.reduce((sum, child) => sum + BoxSizerWindow.share(child), 0);
        // `calculateSpaceForRelatives`: the length less the padding, the fixed children and the spacing between them all.
        const free = visible.reduce((length, child) => length - (BoxSizerWindow.share(child) === 0 ? ((this._vertical ? child.height : child.width) + this._spacing) : this._spacing), (this._vertical ? this.height - (this._verticalPadding * 2) : this.width - (this._horizontalPadding * 2))) + this._spacing;
        let previous: LayoutWindow | undefined;

        for (const child of this.children) {
            if (!child.visible) continue;

            const share = BoxSizerWindow.share(child);

            if (this._vertical) {
                child.setY(previous ? previous.y + previous.height + this._spacing : this._verticalPadding);
                child.setX(this._horizontalPadding);

                if (share > 0) child.setHeight((free * share) / shares);
            } else {
                child.setX(previous ? previous.x + previous.width + this._spacing : this._horizontalPadding);
                child.setY(this._verticalPadding);

                if (share > 0) child.setWidth((free * share) / shares);
            }

            previous = child;
        }
    }
}
