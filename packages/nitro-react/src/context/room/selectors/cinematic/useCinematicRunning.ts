import { useRoomStore } from '../../useRoomStore';

/** A cinematic sequence is running: the room tools are gone and the chat history cannot be opened. */
export const useCinematicRunning = () => useRoomStore(x => x.cinematicRunning);
