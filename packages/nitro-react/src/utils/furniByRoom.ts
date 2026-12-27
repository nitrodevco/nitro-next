/** How the inventory's By Room tab orders, filters and introduces its rooms. */
import { IFurniByRoomInventoryRoom } from '@nitrodevco/nitro-packets';

/** The ownership menu in its order: id, text key, and the English for a hotel without the text. */
export const FURNI_BY_ROOM_OWNERSHIPS = [
    [ 'all', 'inventory.furni.filter.main.all', 'All' ],
    [ 'own', 'inventory.furnibyroom.filter.own', 'Your rooms' ],
    [ 'other', 'inventory.furnibyroom.filter.other', 'Other rooms' ],
] as const;

export type FurniByRoomOwnership = typeof FURNI_BY_ROOM_OWNERSHIPS[number][0];

/** Most furni first; ties keep the server's order. */
export const sortFurniByRoomRooms = (rooms: readonly IFurniByRoomInventoryRoom[]): IFurniByRoomInventoryRoom[] => [ ...rooms ].sort((a, b) => b.furniCount - a.furniCount);

export const furniByRoomSearchTerm = (text: string) => text.trim().toLowerCase();

/** A room that hides its owner is someone else's. With no user name known only "all" shows anything. */
export const filterFurniByRoomRooms = (rooms: readonly IFurniByRoomInventoryRoom[], ownership: FurniByRoomOwnership, searchTerm: string, userName: string): IFurniByRoomInventoryRoom[] => {
    const user = userName.toLowerCase();

    return rooms.filter((room) => {
        const owner = room.ownerName.toLowerCase();

        if ((ownership !== 'all') && ((user === '') || ((owner === user) !== (ownership === 'own')))) return false;

        return room.roomName.toLowerCase().includes(searchTerm) || owner.includes(searchTerm);
    });
};

/** What to say when the list shows no room: the text key and its English. */
export const furniByRoomStatusText = (failed: boolean, rooms: readonly IFurniByRoomInventoryRoom[] | null): readonly [ key: string, fallback: string ] => {
    if (failed) return [ 'inventory.furnibyroom.load.failed', 'Could not load rooms. Reopen By Room to try again.' ];

    if (!rooms) return [ 'generic.loading', 'Loading…' ];

    if (!rooms.length) return [ 'inventory.furnibyroom.empty', 'None of your furniture is in a room.' ];

    return [ 'navigator.no_rooms', 'No rooms found' ];
};
