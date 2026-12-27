import { useRoomStore } from '../../useRoomStore';

/** The room session is in a game, or the room's wired click settings put avatars in "game mode". */
export const useRoomIsPlayingGame = () => useRoomStore(x => x.isPlayingGame || x.isWiredGameMode);
