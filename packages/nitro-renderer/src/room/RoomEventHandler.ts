import {
    IEventDispatcher,
    IRoom,
    IRoomEventHandler,
    IRoomObject,
    IRoomObjectEvent,
    IRoomSpriteMouseEvent,
    RoomObjectBadgeAssetEvent,
    RoomObjectCategoryEnum,
    type RoomObjectEvent,
    RoomObjectFurniIconAssetEvent,
    RoomSpriteMouseEvent,
} from '@nitrodevco/nitro-api';

import { GetFurniIconImageManager } from './FurniIconImageManager';
import { GetRoomContentLoader } from './GetRoomContentLoader';
import { ObjectGroupBadgeUpdateMessage } from './messages';
import { getBadgeAssetName, RoomEnterEffect } from './utils';

/**
 * The engine's end of Flash `RoomObjectEventHandler`: room object events and canvas mouse events
 * pass through here on their way to the UI, which holds the rest of that class
 * (`RoomEventHandler.ts`, `useRoomEventHandler`). What is decided here is what Flash decided
 * before looking at the event at all - the head of `processRoomCanvasMouseEvent` - and what the
 * engine answers without the UI: a furni asking for another furni's icon, and one asking for a badge
 * its asset collection holds already.
 */
export class RoomEventHandler implements IRoomEventHandler {
    private static MAX_EVENTS_BEFORE_HANDLER = 500;

    private _roomObjectEventHandler: ((event: RoomObjectEvent) => void) | undefined = undefined;
    /**
     * What the room's objects raised before the UI first took the room's events. Flash's handler is
     * the engine's own and is there from the start; ours is the UI's, set a render after the room
     * exists, and a room entered with its furni already loaded builds them - and a lit toner or a
     * group furni raises its one event - before that. Undefined once a handler has been set.
     */
    private _eventsBeforeHandler: RoomObjectEvent[] | undefined = [];
    private _roomCanvasMouseHandler: ((event: RoomSpriteMouseEvent, object: IRoomObject) => void) | undefined = undefined;

    constructor(private _room: IRoom) { }

    public handleRoomObjectEvent(event: RoomObjectEvent): void {
        if (!event) return;

        // `RoomObjectEventHandler.handleObjectFurniIconAssetEvent`: Flash's room engine answered this itself.
        if (event instanceof RoomObjectFurniIconAssetEvent && event.type === RoomObjectFurniIconAssetEvent.LOAD_FURNI_ICON) {
            const object = this._room.getRoomObject(event.objectId, this._room.getRoomObjectCategoryForType(event.objectType));

            if (object) GetFurniIconImageManager().requestFurniIconAsset(object, event.wallItem, event.typeId, event.extra);

            return;
        }

        if (event instanceof RoomObjectBadgeAssetEvent && event.type === RoomObjectBadgeAssetEvent.LOAD_BADGE && this.showLoadedBadge(event)) return;

        if (!this._roomObjectEventHandler) {
            // A room nobody takes events from (a previewer) keeps only the first few.
            if (this._eventsBeforeHandler && (this._eventsBeforeHandler.length < RoomEventHandler.MAX_EVENTS_BEFORE_HANDLER)) this._eventsBeforeHandler.push(event);

            return;
        }

        this._roomObjectEventHandler(event);
    }

    /**
     * `RoomEngine.requestBadgeImageAsset` for a badge that is here: the furni is told its name at once.
     * A picture of a furni is drawn from a copy in a room of its own, in one go and with nobody taking
     * that room's events, so a badge that came any later was not on it. One not here yet is the UI's
     * to fetch (`useRoomBadgeAssetHandler`).
     */
    private showLoadedBadge(event: RoomObjectBadgeAssetEvent): boolean {
        const object = this._room.getRoomObject(event.objectId, this._room.getRoomObjectCategoryForType(event.objectType));
        const assetName = getBadgeAssetName(event.badgeId, event.groupBadge);

        if (!object?.logic || !GetRoomContentLoader().getCollection(object.type)?.getAsset(assetName)) return false;

        object.logic.processUpdateMessage(new ObjectGroupBadgeUpdateMessage(event.badgeId, assetName));

        return true;
    }

    public handleRoomCanvasMouseEvent(event: RoomSpriteMouseEvent, object: IRoomObject): void {
        if (!event || !object || RoomEnterEffect.isRunning() || !this._roomCanvasMouseHandler) return;

        if (this.isClickThrough(object)) return;

        this._roomCanvasMouseHandler(event, object);
    }

    /**
     * `RoomEngine.setClickSettings`: every mouse event of a click-through category is dropped, not
     * only clicks, and before the object can claim the event id - so the canvas's next hit, the
     * furni or tile behind, is the one that handles it.
     */
    private isClickThrough(object: IRoomObject): boolean {
        if (!this._room.clickThroughUsers && !this._room.clickThroughFurni) return false;

        switch (this._room.getRoomObjectCategoryForType(object.type)) {
            case RoomObjectCategoryEnum.Unit:
                return this._room.clickThroughUsers;
            case RoomObjectCategoryEnum.Floor:
            case RoomObjectCategoryEnum.Wall:
                return this._room.clickThroughFurni;
        }

        return false;
    }

    public setRoomObjectEventHandler(handler: ((event: IRoomObjectEvent) => void) | undefined): void {
        this._roomObjectEventHandler = handler;

        if (!handler || !this._eventsBeforeHandler) return;

        const events = this._eventsBeforeHandler;

        this._eventsBeforeHandler = undefined;

        for (const event of events) this.handleRoomObjectEvent(event);
    }

    public setRoomCanvasMouseHandler(handler: ((event: IRoomSpriteMouseEvent, object: IRoomObject) => void) | undefined): void {
        this._roomCanvasMouseHandler = handler;
    }

    public get eventDispatcher(): IEventDispatcher {
        return this._room.eventDispatcher;
    }
}
