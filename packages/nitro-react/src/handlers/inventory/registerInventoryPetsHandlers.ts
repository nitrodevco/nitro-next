/**
 * The inventory's pet list and what each pet packet does (`inventoryPetsCommands`).
 *
 * `PetInventory` comes in fragments, handed on once all are in. Whether the room allows pets (what
 * the preview's place button needs) comes from the room's own data handler, not from a pet packet,
 * so it is mirrored onto the slice here.
 *
 * The request flags are of this connection: no list is on its way on a new one.
 */
import { GetGuestRoomResultMessage, IPetData, PetAddedToInventoryEventMessage, PetInventoryEventMessage, PetRemovedFromInventoryEventMessage, PetRenameResultMessage, PetRetirementPriceMessage, PetRetirementResultMessage } from '@nitrodevco/nitro-packets';

import { onPetAddedToInventory, onPetInventory, onPetRemovedFromInventory, onPetRetirementResult, requestPetInventory } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { inventoryStore } from '#base/context/inventory';

import { createFragmentBuffer, mergeMapFragments } from '../fragmentBuffer';
import { on, subscribeAll } from '../packetSubscriptions';

type Fragment = Map<number, IPetData>;

export const registerInventoryPetsHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const { setPetsAllowed, setPetInventoryRequest, setPetRetirementPrice } = inventoryStore.getState();
    const fragments = createFragmentBuffer<Fragment>(mergeMapFragments);

    setPetInventoryRequest(false, false);

    return subscribeAll(subscribe, [
        on(PetInventoryEventMessage, (data) => {
            const pets = fragments.add(data.fragment, data.totalFragments, data.fragmentNo);

            if (!pets) return;

            onPetInventory(send, pets);
        }),

        on(PetAddedToInventoryEventMessage, data => onPetAddedToInventory(data.pet)),

        on(PetRemovedFromInventoryEventMessage, data => onPetRemovedFromInventory(send, data.petId)),

        // A renamed pet's name is in the next list.
        on(PetRenameResultMessage, (data) => {
            if (data.success && inventoryStore.getState().petListInitialized) requestPetInventory(send);
        }),

        on(PetRetirementPriceMessage, data => setPetRetirementPrice(data.credits)),

        on(PetRetirementResultMessage, data => onPetRetirementResult(data.petId, data.success)),

        on(GetGuestRoomResultMessage, (data) => {
            if (data.roomForward) return;

            setPetsAllowed(data.roomInfo.allowPets);
        }),
    ]);
};
