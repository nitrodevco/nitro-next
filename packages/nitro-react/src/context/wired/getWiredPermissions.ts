/**
 * The wired menu's permissions for code outside React (handlers and commands); the hooks in
 * `selectors/` are the same rules for components.
 *
 * - `isEnabled`: the `wired.menu.enabled` config flag, off unless the hotel turns it on.
 * - `isRoomOwnerOrStaff`: the room's owner, or security level 4 and up.
 * - `hasReadPermission` / `hasWritePermission`: owner or staff, otherwise what the last
 *   `WiredPermissions` packet granted.
 */

import { roomStore } from '#base/context/room';
import { configBoolean } from '#base/context/system';
import { ClientGates, hasClientGate } from '#base/context/user';

import { wiredStore } from './store/WiredStore';

export const getWiredMenuEnabled = (): boolean => configBoolean('wired.menu.enabled');

/** `false` outside a room. */
export const getWiredIsRoomOwnerOrStaff = (): boolean => {
    const { room, isRoomOwner } = roomStore.getState();

    if (!room) return false;

    return hasClientGate(ClientGates.WiredMenu) || isRoomOwner;
};

export const getWiredHasReadPermission = (): boolean => getWiredIsRoomOwnerOrStaff() || wiredStore.getState().wiredCanRead;

export const getWiredHasWritePermission = (): boolean => getWiredIsRoomOwnerOrStaff() || wiredStore.getState().wiredCanModify;
