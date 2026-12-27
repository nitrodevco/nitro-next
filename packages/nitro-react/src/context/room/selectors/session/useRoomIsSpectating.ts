import { useRoomStore } from '../../useRoomStore';

/**
 * The user watches the room rather than standing in it. A spectating session has no chat input,
 * friend requests or avatar info widget until spectating ends.
 */
export const useRoomIsSpectating = () => useRoomStore(x => x.isSpectator);
