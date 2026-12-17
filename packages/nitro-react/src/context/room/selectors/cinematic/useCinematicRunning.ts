import { useRoomStore } from '../../useRoomStore';

/** `unk_94ab32`: a cinematic sequence is running - the room tools are gone and the chat history cannot be opened. */
export const useCinematicRunning = () => useRoomStore(x => x.cinematicRunning);
