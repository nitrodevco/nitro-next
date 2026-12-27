/**
 * Brings the inventory back once the thing it was placing is in the room. Only a window hidden for a
 * placement is restored, so a catalogue drag ending in the same event passes through; the catalogue
 * restores its own window.
 *
 * That flag also clears itself whenever the window is up again by any other route: nothing reports a
 * placement the user abandoned, so a stale one would pop the window open on somebody else's
 * placement later.
 */
import { RoomEngineObjectEvent, RoomEngineObjectPlacedEvent } from '@nitrodevco/nitro-api';
import { useEffect } from 'react';

import { onInventoryObjectPlaced, returnInventoryAfterPlacement } from '#base/commands';
import { useInventoryPlacementActions, useInventoryStore } from '#base/context/inventory';
import { useIsWindowVisible } from '#base/context/system';

import { useRoomEventDispatcher } from './useRoomEventDispatcher';

export const useRoomInventoryPlacementHandler = () => {
    const isVisible = useIsWindowVisible('inventory');
    const moverRequested = useInventoryStore(x => x.inventoryMoverRequested);
    const { setInventoryMoverRequested } = useInventoryPlacementActions();

    // The next furni of a stack is placed straight away, and the window comes back when the stack is
    // used up or the drop did not place anything.
    useRoomEventDispatcher<RoomEngineObjectPlacedEvent>(RoomEngineObjectEvent.PLACED, event => onInventoryObjectPlaced(event));

    // A drop onto a user never reaches a tile, but the placement is over either way.
    useRoomEventDispatcher<RoomEngineObjectEvent>(RoomEngineObjectEvent.PLACED_ON_USER, () => returnInventoryAfterPlacement());

    useEffect(() => {
        if (isVisible && moverRequested) setInventoryMoverRequested(false);
    }, [ isVisible, moverRequested, setInventoryMoverRequested ]);
};
