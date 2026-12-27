import { useRoomStore } from '../../useRoomStore';

/** Your rights in the room; `None` while play test is on. */
export const useOwnControllerLevel = () => useRoomStore(x => x.controllerLevel);
