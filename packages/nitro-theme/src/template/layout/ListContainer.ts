import type { WindowEventType } from './LayoutWindow';
import { LayoutWindow } from './LayoutWindow';
import type { ListWindow } from './ListWindow';
import type { TemplateRect } from './templateLayoutTypes';

/** An `ItemListController`'s `_CONTAINER`: its events reach the list first, as its listeners do. */
export class ListContainer extends LayoutWindow {
    private _list: ListWindow | undefined;

    constructor(list: ListWindow, rect: TemplateRect, param: number) {
        super(undefined, rect, param, list);
        this._list = list;
    }

    public override update(source: LayoutWindow, type: WindowEventType, related?: LayoutWindow): void {
        if (source === this || type.startsWith('CHILD_')) this._list?.containerEvent(type);

        super.update(source, type, related);
    }
}
