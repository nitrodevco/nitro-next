import { useRoomStore } from '../../useRoomStore';

/** The room's chat bubbles show: always, except in a sequence that hides them. */
export const useCinematicChatVisible = () => useRoomStore(x => !x.cinematicRunning || x.cinematicRoomSpeechVisible);
