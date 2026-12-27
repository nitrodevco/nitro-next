import { useRoomStore } from '../../useRoomStore';

/** The cinematic camera has the room's camera, or is still bringing it back. */
export const useCinematicControlled = () => useRoomStore(x => x.cinematicControlled);
