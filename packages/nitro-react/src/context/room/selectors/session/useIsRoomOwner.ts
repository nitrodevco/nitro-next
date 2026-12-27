import { useRoomStore } from '../../useRoomStore';

export const useIsRoomOwner = () => useRoomStore(x => x.isRoomOwner);
