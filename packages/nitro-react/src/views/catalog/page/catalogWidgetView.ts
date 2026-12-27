/**
 * How a catalogue widget draws. A widget component renders nothing: it hands `useCatalogWidgetView`
 * a `CatalogWidgetView`, saying what it does to its container, and `CatalogPageView` draws the
 * page's template with every widget's view applied. `template` is the widget's own asset, added in
 * the container, and `bindings` and `arrange` resolve inside it. Without one, or in a container
 * tagged `EMBEDDED`, they resolve inside the container.
 */
import { TemplateBindings, TemplateContext, TemplateWindows } from '@nitrodevco/nitro-theme';
import { createContext, useContext, useLayoutEffect } from 'react';

export interface CatalogWidgetView {
    /** The widget's own view asset (`attachWidgetView`), when it builds one. */
    template?: string;
    /** What the widget sets, by names inside its view (or its container); `''` is the view's root (the container). */
    bindings: TemplateBindings;
    /** What the widget sizes and moves once its view is laid out, found the same way. */
    arrange?: (windows: TemplateWindows) => void;
    /**
     * What the widget sets outside its container, found from the page's window: another widget's
     * container it hides.
     */
    page?: TemplateBindings;
    /**
     * Not Flash's: what the widget shows, for a theme's bindings of it - its view's context (the clone
     * of `template`), or in an `EMBEDDED` container the page window's, with every such widget's keys.
     */
    context?: TemplateContext;
    /**
     * `init()` failed: the container is taken off the page with the widgets inside it, which are
     * disposed and hear nothing more.
     */
    removed?: boolean;
}

/**
 * The views of one page's widgets, by container path. Each change makes a new map, so a render
 * reading the snapshot sees it change.
 */
export class CatalogWidgetViewStore {
    private _views: ReadonlyMap<string, CatalogWidgetView> = new Map();
    private _listeners = new Set<() => void>();

    public readonly subscribe = (listener: () => void) => {
        this._listeners.add(listener);

        return () => {
            this._listeners.delete(listener);
        };
    };

    public readonly getSnapshot = (): ReadonlyMap<string, CatalogWidgetView> => this._views;

    /**
     * The containers whose widget was removed, as one string: unchanged while the set is, however
     * often views change.
     */
    public readonly getRemoved = (): string => this._removed;

    private _removed = '';

    public set(container: string, view: CatalogWidgetView | undefined): void {
        if (!view && !this._views.has(container)) return;

        const views = new Map(this._views);

        if (view) views.set(container, view);
        else views.delete(container);

        this._views = views;
        this._removed = [ ...views ].filter(([ , entry ]) => entry.removed).map(([ path ]) => path).join('\n');

        for (const listener of this._listeners) listener();
    }
}

/** The page's store and the container path a widget component draws into. */
export interface CatalogWidgetSlotContext {
    store: CatalogWidgetViewStore;
    container: string;
}

export const CatalogWidgetSlotContext = createContext<CatalogWidgetSlotContext | undefined>(undefined);

/**
 * Publishes what the calling widget does to its container, on every render of the widget: a widget
 * is no child of the page's template, so the template redrawing does not render it again. Withdrawn
 * when the widget unmounts (`init()` failed, or the page closed), which leaves the container as the
 * layout has it.
 */
export const useCatalogWidgetView = (view: CatalogWidgetView | undefined) => {
    const slot = useContext(CatalogWidgetSlotContext);

    useLayoutEffect(() => {
        slot?.store.set(slot.container, view);
    });

    useLayoutEffect(() => () => slot?.store.set(slot.container, undefined), [ slot ]);
};

/** The attached view takes its container's size, unless the container is tagged `FIXED`. */
export const fitWidgetView = ({ root }: TemplateWindows) => {
    const view = root();
    const container = view?.parent;

    if (view && container) view.setRectangle(0, 0, container.width, container.height);
};
