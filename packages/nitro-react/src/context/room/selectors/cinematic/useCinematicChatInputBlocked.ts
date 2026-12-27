import { useRoomStore } from '../../useRoomStore';

/** A cinematic sequence that does not let the user chat is running. */
export const useCinematicChatInputBlocked = () => useRoomStore(x => x.cinematicRunning && !x.cinematicChatAllowed);
