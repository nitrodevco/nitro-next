import { useRoomStore } from '../../useRoomStore';

/** `HabboFreeFlowChat.unk_04c87b`: the room's chat bubbles show - always, but in a sequence that hides them. */
export const useCinematicChatVisible = () => useRoomStore(x => !x.cinematicRunning || x.cinematicRoomSpeechVisible);
