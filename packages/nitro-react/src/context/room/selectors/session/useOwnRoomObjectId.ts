import { RoomObjectUserType } from '@nitrodevco/nitro-api';

import { useUserStore } from '#base/context/user';

import { useRoomObjectIdByWebId } from '../useRoomObjectIdByWebId';

/**
 * The room object your own avatar stands as, found by the unit's `webID` as the infostand tells own
 * from peer, never by a remembered index. The store's `ownRoomIndex` is written only when the own
 * user id was already known as the unit arrived. A room whose `Users` sat in the queue of packets
 * while the UI mounted is entered before the id is known, and the index then stays -1 for the whole
 * session, which made the object menu open the peer menu over your own avatar. The web id index is
 * filled for every unit as it arrives, so this answers whichever order the two packets come in.
 */
export const useOwnRoomObjectId = () => {
    const ownUserId = useUserStore(x => x.userId);

    return useRoomObjectIdByWebId(ownUserId, RoomObjectUserType.User) ?? -1;
};
