/**
 * Whether the current room has its floor map and can be shown.
 *
 * It listens with `useSyncExternalStore` rather than `useRoomEventDispatcher`, which attaches in an
 * effect. The floor map of a room the server already has loaded (from the visit history, say) can
 * arrive after the render that saw "not initialized" and before that effect, leaving a black screen.
 */
import { RoomEngineEvent } from '@nitrodevco/nitro-api';

import { useRoomEventSnapshot } from './useRoomEventSnapshot';

const ROOM_STATE_EVENTS = [ RoomEngineEvent.INITIALIZED, RoomEngineEvent.DISPOSED ];

export const useRoomIsInitialized = () => useRoomEventSnapshot(ROOM_STATE_EVENTS, room => room?.isInitialized ?? false);
