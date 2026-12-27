import { RoomObjectCategoryEnum } from '../object';

/**
 * One furniture widget a room object has asked for (a stickie's text, a trophy's engraving, a
 * present's contents); the UI opens it against the object that asked.
 *
 * The request carries the object rather than its data: a room object's model is not reactive, so a
 * widget re-reads it on demand. `sequence` tells it to. A logic that re-dispatches the same request
 * after the server updates the object (`FurnitureStickieLogic`, on every item-data update) bumps it.
 *
 * `TData` is whatever the widget's own packet handler puts on the request. Each widget names that
 * shape where it reads it, the only place the two sides have to agree.
 */
export interface IRoomWidgetRequest<TData = unknown> {
    /** The `RoomObjectWidgetRequestEvent` type that asked for it - also the key it is stored under. */
    type: string;
    objectId: number;
    category: RoomObjectCategoryEnum;
    objectType: string;
    /** Bumped every time the same widget is requested again; widgets use it to re-read the model. */
    sequence: number;
    /** Whatever the widget's own packet handler has since put there (a present's contents, a dimmer's presets). */
    data?: TData;
}

/**
 * The context menu a selected piece of furniture offers (a `ContextMenuEnum` value).
 * Selection-driven rather than use-driven, so it is tracked apart from the widgets and consumed by
 * the object menu.
 */
export interface IRoomWidgetContextMenu {
    menu: string;
    objectId: number;
    category: RoomObjectCategoryEnum;
}
