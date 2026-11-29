/**
 * The inventory's pets page - `inventory/pets/PetsView` with its `PetsGridItem` thumbs
 * (`inventory_thumb_xml`), on `inventory_xml`'s `pets` window, as Habbo's build 116 has them: the
 * layout drawn is that build's.
 *
 * - `getWindowContainer` asks for the list unless one has arrived
 *   (`HabboInventory.checkCategoryInitilization('pets')`).
 * - `updateState` / `updateContainerVisibility`: until the list has arrived the window's
 *   `loading_container` shows, while it holds nothing its `empty_container` (`PetsView` sets them
 *   as the furni page does - `InventoryView` draws them); otherwise `options_container`,
 *   `filter.rarity`, `grid` and `preview_container`.
 * - `updateFilterOptions`: `filter.options` lists "all types" and the types the user owns;
 *   `filter.rarity` the monster plants' rarity levels, and is enabled only while the type is the
 *   monster plant (16). The `filter` box matches a pet's name or its type's name; it applies with
 *   the next update - Enter, or a filter picked - and clears on Escape or `clear_filter_button`.
 * - `updateGrid`: a pet that leaves the grid takes the selection with it, and the first one shown
 *   is selected instead (`selectFirst`).
 * - A thumb (`PetsGridItem`): the pet's head centred in `bitmap`, at direction 3 - a horse, monster
 *   plant, gnome, leprechaun or cow is drawn whole, and a horse or a
 *   monster plant (in the growth posture its level names) at direction 2 - its rarity plaque, `BG_COLOR`
 *   green while it is unseen (category 3), and the `outline` while selected; a press selects it, a
 *   press that leaves the thumb drags the pet into the room.
 * - `updatePreview`: the name, the picture at direction 4 (2 for a monster plant) - scaled down to
 *   `preview_image` when it is larger, never up - and the type. `preview_info` says where the pet
 *   is: "In inventory", else its room's name, else "In this room" or `Room #<id>` for a room with no
 *   name. `place_button` shows unless the pet is in this room: "Place to room" for a pet in the
 *   inventory, which works for the owner or anyone where pets are allowed
 *   (`PetsModel.placePetToRoom`), and "Go to pet" for one in another room, which always works and
 *   closes the inventory to go there. `retire_pet_button` shows for a pet in the inventory once
 *   the price of a retirement has arrived, until one is sent for it; it asks first
 *   (`askToRetireInventoryPet`).
 *
 * A pet's room is the server's for a session that announced `pet_inventory_locations`; any other
 * session has every pet in the inventory, so it reads "In inventory" with the place button as it
 * was. Before build 116 `preview_info` was set to whether the room takes pets and never shown (the
 * layout hides it and nothing showed it).
 *
 * The thumbs Flash asks for at scale 32 - a horse, monster plant, gnome or leprechaun - are the 64
 * render at half its size: no scale-32 assets are published.
 *
 * Not ported: the breeding dialogs, which are a feature of their own.
 */
import { PetType } from '@nitrodevco/nitro-api';
import { useEffect, useRef, useState } from 'react';

import { askToRetireInventoryPet, checkPetInventoryInitialization, goToInventoryPetRoom, placeInventoryPetToRoom } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { canRetireInventoryPet, UnseenItemCategory, useInventoryPetsActions, useInventoryStore, useInventoryUnseenIds } from '#base/context/inventory';
import { useIsRoomOwner, useRoomStore } from '#base/context/room';
import { useTranslation } from '#base/context/system';
import { TemplateItem } from '#base/theme';
import { RarityItemGridOverlayView } from '#base/views/shared/RarityItemGridOverlayView';

import { findInventoryElement, InventoryPage, InventoryPageContext, inventoryPagePath, inventoryPageState, inventoryTemplateId, inventoryThumbLook, NO_INVENTORY_PAGE } from './inventoryPage';
import { InventoryPetImage } from './InventoryPetImage';

/**
 * `PetsGridItem`: the types a thumb draws whole - every other is the head alone - and of those the
 * ones it asks for at scale 32, drawn here at half the 64 render's size. A horse and a monster plant
 * also face direction 2.
 */
const WHOLE_THUMB_TYPES: readonly number[] = [ PetType.HORSE, PetType.MONSTERPLANT, PetType.GNOME, PetType.LEPRECHAUN, PetType.COW ];
const SMALL_THUMB_TYPES: readonly number[] = [ PetType.HORSE, PetType.MONSTERPLANT, PetType.GNOME, PetType.LEPRECHAUN ];
/** `PetsGridItem` / `updatePreview`'s directions, as `getPetImage` turns them into degrees (`* 45`). */
const THUMB_DIRECTION = 3;
const PREVIEW_DIRECTION = 4;
const MONSTERPLANT_DIRECTION = 2;

/** `filter.options` / `filter.rarity`'s "everything" entry. */
const FILTER_ALL = -1;

/** `inventory_thumb_xml`'s `bitmap` (40x40): the picture is centred in it. */
const THUMB_SIZE = 40;

const page = (name?: string) => inventoryPagePath('pets', name);

export const useInventoryPetsPage = ({ active, templates }: InventoryPageContext): InventoryPage => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const pets = useInventoryStore(x => x.pets);
    const listInitialized = useInventoryStore(x => x.petListInitialized);
    const selectedPetId = useInventoryStore(x => x.petSelectedId);
    const unseenPetIds = useInventoryUnseenIds(UnseenItemCategory.PET);
    const petsAllowed = useRoomStore(x => x.allowPets);
    // `roomSession.roomId`: the room the user is in, none outside one.
    const currentRoomId = useRoomStore(x => x.room?.roomId);
    const retirementPrice = useInventoryStore(x => x.petRetirementPrice);
    const retirementsPending = useInventoryStore(x => x.petRetirementsPending);
    const isRoomOwner = useIsRoomOwner();
    const { selectPet } = useInventoryPetsActions();
    const [ typeFilter, setTypeFilter ] = useState(FILTER_ALL);
    const [ rarityFilter, setRarityFilter ] = useState(FILTER_ALL);
    // The `filter` box's caption, and the search term the last update read from it (`getSearchTerm`).
    const [ filterCaption, setFilterCaption ] = useState('');
    const [ searchTerm, setSearchTerm ] = useState('');
    // The thumb held down, so leaving it is a drag (`PetsGridItem.eventHandler`).
    const heldPet = useRef(-1);

    useEffect(() => {
        if (active) checkPetInventoryInitialization(send);
    }, [ active, send ]);

    // `getAvailableTypeFilterIds`: "all", then the owned types in ascending order.
    const typeIds = [ FILTER_ALL, ...[ ...new Set(pets.map(pet => pet.figureData.typeId)) ].sort((a, b) => a - b) ];
    const shownType = typeIds.includes(typeFilter) ? typeFilter : FILTER_ALL;
    // `isRarityFilterEnabled` / `getAvailableRarityFilterIds`: "all", then the monster plants' levels.
    const rarityEnabled = shownType === PetType.MONSTERPLANT;
    const rarityIds = [ FILTER_ALL, ...[ ...new Set(pets.filter(pet => (pet.figureData.typeId === PetType.MONSTERPLANT) && (pet.rarityLevel >= 0)).map(pet => pet.rarityLevel)) ].sort((a, b) => a - b) ];
    const shownRarity = (rarityEnabled && rarityIds.includes(rarityFilter)) ? rarityFilter : FILTER_ALL;

    const typeLabel = (typeId: number) => t(`pet.type.${typeId}`);

    // `passesFilter`.
    const visiblePets = pets.filter((pet) => {
        if ((shownType !== FILTER_ALL) && (pet.figureData.typeId !== shownType)) return false;

        if ((shownRarity !== FILTER_ALL) && (pet.rarityLevel !== shownRarity)) return false;

        if (!searchTerm) return true;

        return pet.name.toLowerCase().includes(searchTerm) || typeLabel(pet.figureData.typeId).toLowerCase().includes(searchTerm);
    });

    // `updateGrid`: a selection the grid no longer shows goes to its first pet (`selectFirst`).
    const selectedPet = visiblePets.find(pet => pet.id === selectedPetId);
    const firstVisibleId = visiblePets[0]?.id;

    useEffect(() => {
        if (active && !selectedPet && (firstVisibleId !== undefined)) selectPet(firstVisibleId);
    }, [ active, selectedPet, firstVisibleId, selectPet ]);

    if (!active) return NO_INVENTORY_PAGE;

    // `updateState`: 3 once the list holds something.
    const showContent = listInitialized && (pets.length > 0);

    /** `update()` with the box's caption as the search term. */
    const update = (caption: string = filterCaption) => setSearchTerm(caption.toLowerCase());

    const clearFilter = () => {
        setFilterCaption('');
        update('');
    };

    const thumbTemplate = templates[inventoryTemplateId('inventory_thumb_xml')];
    const thumbs: TemplateItem[] = thumbTemplate
        ? visiblePets.map((pet) => {
                const typeId = pet.figureData.typeId;
                const direction = ((typeId === PetType.MONSTERPLANT) || (typeId === PetType.HORSE)) ? MONSTERPLANT_DIRECTION : THUMB_DIRECTION;

                return {
                    key: String(pet.id),
                    from: thumbTemplate,
                    bindings: {
                        '': {
                            onPointerDown: () => {
                                selectPet(pet.id);
                                heldPet.current = pet.id;
                            },
                            onPointerUp: () => {
                                heldPet.current = -1;
                            },
                            // `WME_OUT` with the thumb held: `placePetToRoom(id, true)`.
                            onPointerOut: () => {
                                if (heldPet.current !== pet.id) return;

                                heldPet.current = -1;
                                placeInventoryPetToRoom(send, pet.id);
                            },
                        },
                        ...inventoryThumbLook(pet.id === selectedPet?.id, unseenPetIds.includes(pet.id)),
                        bitmap: {
                            children: (
                                <InventoryPetImage
                                    pet={pet}
                                    direction={direction}
                                    width={THUMB_SIZE}
                                    height={THUMB_SIZE}
                                    headOnly={!WHOLE_THUMB_TYPES.includes(typeId)}
                                    halfSize={SMALL_THUMB_TYPES.includes(typeId)}
                                />
                            ),
                        },
                        // `updateRarityOverlay`.
                        rarity_item_overlay_container: (pet.rarityLevel >= 0) ? { visible: true, children: <RarityItemGridOverlayView rarityLevel={pet.rarityLevel} /> } : { visible: false },
                    },
                };
            })
        : [];

    // `updatePreview`: where the pet is. A room the list gave no name for is this room (the model's
    // own word for a pet the session has) or a bare number.
    const petRoom = selectedPet?.room ?? null;
    const inCurrentRoom = !!petRoom && (petRoom.id === currentRoomId);
    const previewInfo = !petRoom
        ? t('inventory.pets.ininventory', 'In inventory')
        : (petRoom.name || (inCurrentRoom ? t('inventory.pets.inroom', 'In this room') : `Room #${petRoom.id}`));
    // `preview_image`'s own size in the layout: the bitmap `updatePreview` draws the picture into.
    const previewImage = findInventoryElement(templates, page('preview_image'));

    return {
        state: inventoryPageState(listInitialized, pets.length),
        bindings: {
            [page('options_container')]: { visible: showContent },
            [page('filter.rarity')]: {
                visible: showContent,
                // `getRarityFilterLabel`: "all" is a text, a level its number.
                options: rarityIds.map(rarity => ((rarity === FILTER_ALL) ? t('inventory.pets.filter.rarity.all') : String(rarity))),
                selection: Math.max(0, rarityIds.indexOf(shownRarity)),
                disabled: !rarityEnabled,
                onSelect: (index) => {
                    setRarityFilter(rarityIds[index]);
                    update();
                },
            },
            [page('grid')]: { visible: showContent, items: thumbs },
            [page('preview_container')]: { visible: showContent },

            [page('filter')]: {
                caption: filterCaption,
                onChange: setFilterCaption,
                onEnter: () => update(),
                onKeyDown: (key) => {
                    if (key === 'Escape') clearFilter();
                },
            },
            [page('clear_filter_button')]: { visible: filterCaption.length > 0, onPointerTap: clearFilter },
            [page('filter.options')]: {
                options: typeIds.map(typeId => ((typeId === FILTER_ALL) ? t('inventory.pets.filter.type.all', 'All types') : typeLabel(typeId))),
                selection: Math.max(0, typeIds.indexOf(shownType)),
                onSelect: (index) => {
                    setTypeFilter(typeIds[index]);
                    update();
                },
            },

            [page('preview_text')]: { caption: selectedPet?.name ?? '' },
            [page('preview_image')]: {
                children: selectedPet && previewImage && (
                    <InventoryPetImage
                        key={selectedPet.id}
                        pet={selectedPet}
                        direction={(selectedPet.figureData.typeId === PetType.MONSTERPLANT) ? MONSTERPLANT_DIRECTION : PREVIEW_DIRECTION}
                        width={previewImage.width}
                        height={previewImage.height}
                        fit
                    />
                ),
            },
            [page('preview_description')]: { caption: selectedPet ? typeLabel(selectedPet.figureData.typeId) : '' },
            [page('preview_info')]: { visible: !!selectedPet, caption: previewInfo },
            [page('place_button')]: {
                visible: !!selectedPet && !inCurrentRoom,
                caption: petRoom ? t('inventory.pets.gotopet', 'Go to pet') : t('inventory.pets.placetoroom', 'Place to room'),
                disabled: !(selectedPet && (petRoom || isRoomOwner || petsAllowed)),
                // `startPlacingHandler2`: to the pet's room, or the pet into this one.
                onPointerTap: () => {
                    if (!selectedPet) return;

                    if (selectedPet.room) goToInventoryPetRoom(send, selectedPet.id);
                    else placeInventoryPetToRoom(send, selectedPet.id);
                },
            },
            [page('retire_pet_button')]: {
                // `PetsModel.unk_20f9e2`.
                visible: canRetireInventoryPet(selectedPet, retirementPrice, retirementsPending),
                caption: t('inventory.pets.sendtoholiday.button', 'Send to retirement'),
                onPointerTap: () => selectedPet && askToRetireInventoryPet(send, selectedPet.id),
            },
        },
    };
};
