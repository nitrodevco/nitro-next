import { useRoomStore } from '../../useRoomStore';

/** `RoomEngine.unk_bbcc42`: the cinematic camera has the room's camera, or is still bringing it back. */
export const useCinematicControlled = () => useRoomStore(x => x.cinematicControlled);
