import { useRoomStore } from '../../useRoomStore';

/** `RoomDesktop.unk_ea2bb5`: a sequence that does not let the user chat is running. */
export const useCinematicChatInputBlocked = () => useRoomStore(x => x.cinematicRunning && !x.cinematicChatAllowed);
