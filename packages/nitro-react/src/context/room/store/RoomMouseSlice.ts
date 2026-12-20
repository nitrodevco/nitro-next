/**
 * Bookkeeping for the room's mouse handling: the last event id per object category, so a move
 * is not handled twice, who currently owns the cursor, and the last mouse move the room's objects
 * raised (`RoomObjectEventHandler._moveMouseEventCache`), which `recalibrateMovements` handles
 * again when the object being placed or moved turns without the pointer moving.
 */
import { RoomObjectCategoryEnum, RoomObjectMouseEvent } from '@nitrodevco/nitro-api';
import { StateCreator } from 'zustand';

type State = {
    eventIds: Map<RoomObjectCategoryEnum, Map<string, number>>;
    cursorOwners: string[];
    hasCursorUpdate: boolean;
    moveMouseEventCache: RoomObjectMouseEvent | undefined;
};

type Actions = {
    getMouseEventId: (category: RoomObjectCategoryEnum, type: string) => number | undefined;
    setMouseEventId: (category: RoomObjectCategoryEnum, type: string, eventId: number) => void;
    addCursorOwner: (objectId: number, category: RoomObjectCategoryEnum) => void;
    removeCursorOwner: (objectId: number, category: RoomObjectCategoryEnum) => void;
    hasAndResetCursorUpdate: () => boolean;
    hasCursorOwners: () => boolean;
    setMoveMouseEventCache: (event: RoomObjectMouseEvent) => void;
    getMoveMouseEventCache: () => RoomObjectMouseEvent | undefined;
};

export const RoomMouseSliceInitialState: State = {
    eventIds: new Map(),
    cursorOwners: [],
    hasCursorUpdate: false,
    moveMouseEventCache: undefined,
};

export type RoomMouseSlice = State & Actions;

export const createRoomMouseSlice: StateCreator<RoomMouseSlice, [], [], RoomMouseSlice> = (set, get) => ({
    ...RoomMouseSliceInitialState,
    getMouseEventId: (category: RoomObjectCategoryEnum, type: string) => {
        return get().eventIds.get(category)?.get(type);
    },
    setMouseEventId: (category: RoomObjectCategoryEnum, type: string, eventId: number) => {
        let map = get().eventIds.get(category);

        if (!map) {
            map = new Map();
            get().eventIds.set(category, map);
        }

        map.set(type, eventId);
    },
    addCursorOwner: (objectId: number, category: RoomObjectCategoryEnum) => {
        const key = `${category}_${objectId}`;

        set((x) => {
            if (x.cursorOwners.indexOf(key) >= 0) return x;

            return { cursorOwners: [ ...x.cursorOwners, key ], hasCursorUpdate: true };
        });
    },
    removeCursorOwner: (objectId: number, category: RoomObjectCategoryEnum) => {
        const key = `${category}_${objectId}`;

        set((x) => {
            const index = x.cursorOwners.indexOf(key);

            if (index === -1) return x;

            const cursorOwners = [ ...x.cursorOwners ];

            cursorOwners.splice(index, 1);

            return { cursorOwners, hasCursorUpdate: true };
        });
    },
    hasAndResetCursorUpdate: () => {
        if (!get().hasCursorUpdate) return false;

        set({ hasCursorUpdate: false });

        return true;
    },
    hasCursorOwners: () => get().cursorOwners.length > 0,
    setMoveMouseEventCache: (event: RoomObjectMouseEvent) => set({ moveMouseEventCache: event }),
    getMoveMouseEventCache: () => get().moveMouseEventCache,
});
