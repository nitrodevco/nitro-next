/**
 * Not Flash's: `room.previewer`, the hotel variable with which a theme gives the previewer's room
 * (the one every object showcase draws in) another look. While it is unset, Flash's floor `110` and
 * wall `99999` stay.
 *
 * The value is `{ "floorType": "<id>", "wallType": "<id>", "landscapeType": "<id>" }`, the object or
 * the object as JSON text, naming other plane types of the room's visualization. A field left out
 * keeps Flash's. Read once, when a previewer room is first made. Kept free of runtime imports, so a
 * test can run it under Node.
 */
export const ROOM_PREVIEWER_KEY = 'room.previewer';

export interface RoomPreviewerLook {
    floorType: string;
    wallType: string;
    landscapeType?: string;
}

export const FLASH_ROOM_PREVIEWER_LOOK: RoomPreviewerLook = { floorType: '110', wallType: '99999' };

const planeType = (value: unknown) => ((typeof value === 'string' && value.trim().length) ? value.trim() : (typeof value === 'number' && Number.isFinite(value)) ? String(value) : undefined);

/** The look a `room.previewer` value asks for: Flash's for anything it leaves out or gets wrong. */
export const readRoomPreviewerLook = (value: unknown): RoomPreviewerLook => {
    let parsed = value;

    if (typeof parsed === 'string') {
        try {
            parsed = JSON.parse(parsed) as unknown;
        } catch {
            return FLASH_ROOM_PREVIEWER_LOOK;
        }
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return FLASH_ROOM_PREVIEWER_LOOK;

    const entry = parsed as Record<string, unknown>;
    const landscapeType = planeType(entry.landscapeType);

    return {
        floorType: planeType(entry.floorType) ?? FLASH_ROOM_PREVIEWER_LOOK.floorType,
        wallType: planeType(entry.wallType) ?? FLASH_ROOM_PREVIEWER_LOOK.wallType,
        ...(landscapeType !== undefined && { landscapeType }),
    };
};
