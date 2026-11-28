/**
 * How the inventory's `furni_by_room` tab of Habbo's build 116 orders, filters and introduces its
 * rooms - the sort of `UnknownClass_8f8603`'s list listener, its `unk_bb70f0`, the ownership menu's
 * table (`elr`) and the status line of `updateView`.
 *
 * Pure: the user's name and what the store holds come in, so the page and the commands pass them.
 */
import { IFurniByRoomInventoryRoom } from '@nitrodevco/nitro-packets';

/** `elr`: the `room_ownership` menu's entries in its order - the id, its text, and build 116's English where the hotel has none. */
export const FURNI_BY_ROOM_OWNERSHIPS = [
    [ 'all', 'inventory.furni.filter.main.all', 'All' ],
    [ 'own', 'inventory.furnibyroom.filter.own', 'Your rooms' ],
    [ 'other', 'inventory.furnibyroom.filter.other', 'Other rooms' ],
] as const;

export type FurniByRoomOwnership = typeof FURNI_BY_ROOM_OWNERSHIPS[number][0];

/** The list listener's order: most furni first; rooms with as many keep the order the server gave them. */
export const sortFurniByRoomRooms = (rooms: readonly IFurniByRoomInventoryRoom[]): IFurniByRoomInventoryRoom[] => [ ...rooms ].sort((a, b) => b.furniCount - a.furniCount);

/** `room_search`'s `WE_CHANGE`: the term the list is filtered by, from what the box holds. */
export const furniByRoomSearchTerm = (text: string) => text.trim().toLowerCase();

/**
 * `unk_bb70f0`: the rooms the list shows. A room is the user's own when its owner's name is the
 * user's, case aside - one that hides its owner is someone else's - and with no user name known
 * only "all" shows anything. The search term (`furniByRoomSearchTerm`) has to be in the room's name
 * or its owner's, case aside; an empty one is in every name.
 */
export const filterFurniByRoomRooms = (rooms: readonly IFurniByRoomInventoryRoom[], ownership: FurniByRoomOwnership, searchTerm: string, userName: string): IFurniByRoomInventoryRoom[] => {
    const user = userName.toLowerCase();

    return rooms.filter((room) => {
        const owner = room.ownerName.toLowerCase();

        if ((ownership !== 'all') && ((user === '') || ((owner === user) !== (ownership === 'own')))) return false;

        return room.roomName.toLowerCase().includes(searchTerm) || owner.includes(searchTerm);
    });
};

/**
 * `updateView`'s `room_list_status`, for a list that shows no room: the text key and build 116's
 * English - the list could not be had, it has not arrived, it holds nothing, or the filters left
 * nothing of it.
 */
export const furniByRoomStatusText = (failed: boolean, rooms: readonly IFurniByRoomInventoryRoom[] | null): readonly [ key: string, fallback: string ] => {
    if (failed) return [ 'inventory.furnibyroom.load.failed', 'Could not load rooms. Reopen By Room to try again.' ];

    if (!rooms) return [ 'generic.loading', 'Loading…' ];

    if (!rooms.length) return [ 'inventory.furnibyroom.empty', 'None of your furniture is in a room.' ];

    return [ 'navigator.no_rooms', 'No rooms found' ];
};
