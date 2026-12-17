import { NitroEvent } from '../NitroEvent';

export class RoomEngineEvent extends NitroEvent {
    public static INITIALIZED: string = 'REE_INITIALIZED' as const;
    public static ENGINE_INITIALIZED: string = 'REE_ENGINE_INITIALIZED' as const;
    public static OBJECTS_INITIALIZED: string = 'REE_OBJECTS_INITIALIZED' as const;
    public static NORMAL_MODE: string = 'REE_NORMAL_MODE' as const;
    public static GAME_MODE: string = 'REE_GAME_MODE' as const;
    public static ROOM_ZOOMED: string = 'REE_ROOM_ZOOMED' as const;
    public static DISPOSED: string = 'REE_DISPOSED' as const;
    public static ROOM_ENTRANCE_AFTER_SPECTATE: string = 'REE_ENTRANCE_AFTER_SPECTATE' as const;
    /** Build 140: the wired cinematic camera took the room's camera, gave it back or changed what it allows (`Room.setCinematicControl`). */
    public static CINEMATIC_CAMERA_CONTROL: string = 'REE_CINEMATIC_CAMERA_CONTROL' as const;
    /** Build 140: the user is about to zoom the room, which ends the zoom the cinematic camera runs. */
    public static CINEMATIC_CAMERA_MANUAL_ZOOM: string = 'REE_CINEMATIC_CAMERA_MANUAL_ZOOM' as const;
    /** Not Flash's, where `RoomDesktop` is called directly: the cinematic camera starts a zoom, which ends the user's own. */
    public static CINEMATIC_CAMERA_ZOOM: string = 'REE_CINEMATIC_CAMERA_ZOOM' as const;

    private _roomId: number;

    constructor(type: string, roomId: number) {
        super(type);

        this._roomId = roomId;
    }

    public get roomId(): number {
        return this._roomId;
    }
}
