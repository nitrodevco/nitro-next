/**
 * The inventory's pets page - `inventory/pets/PetsView` with its `PetsGridItem` thumbs
 * (`inventory_thumb_xml`), on `inventory_xml`'s `pets` window, as Habbo's build 128 has them: the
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
 *   monster plant (16). `filter.location`, new in build 128 (`init`), is any location, in the
 *   inventory or in a room. The `filter` box matches a pet's name or its type's name; it applies
 *   with the next update - Enter, or a filter picked - and clears on Escape or
 *   `clear_filter_button`. `passesFilter` is `inventoryPetsFilter`.
 * - `updateGrid`: a pet that leaves the grid takes the selection with it, and the first one shown
 *   is selected instead (`selectFirst`).
 * - A thumb (`PetsGridItem`): the pet's head centred in `bitmap`, at direction 3 - a horse, monster
 *   plant, gnome, leprechaun or cow is drawn whole, and a horse or a
 *   monster plant (in the growth posture its level names) at direction 2 - its rarity plaque, `BG_COLOR`
 *   green while it is unseen (category 3), and the `outline` while selected; a press selects it, a
 *   press that leaves the thumb drags the pet into the room (`placePetToRoom(id, true)`).
 * - `updatePreview`: the name, the picture at direction 4 (2 for a monster plant) and the type.
 *   `preview_info` shows only for a pet in a room: its room's name, else "In room" for this room
 *   and "In room (#<id>)" for another. `place_button` shows unless the pet is in this room: "Place
 *   in room" for a pet in the inventory, which works for the owner or anyone where pets are allowed
 *   (`PetsModel.placePetToRoom`), and "Go to your pet" for one in another room, which always works
 *   and closes the inventory to go there. `retire_pet_button`, "Send to holiday", shows for a pet in
 *   the inventory once the price of a holiday has arrived, until one is sent for it; it asks first,
 *   in `pet_holiday_confirm` (`askToRetireInventoryPet`, `InventoryPetHolidayConfirmView`).
 * - Build 128's `updatePreview` then stacks the panel up from `preview_container`'s bottom
 *   (`arrangePreview`, which Flash also runs on the container's `WE_RESIZED`), and the picture is
 *   drawn into `preview_image` at the height that leaves - from build 136 as it is, centred, where
 *   builds 116 to 135 scaled a larger one down to it.
 * - Pressing the picture places the pet as the button does (`init`'s `WME_DOWN` on `preview_image`,
 *   `startPlacingHandler`).
 *
 * A pet's room is the server's for a session that announced `pet_inventory_locations`; any other
 * session has every pet in the inventory, so the place button works as it did and a room location
 * lists nothing.
 *
 * The holiday confirmation is a modal dialog of its own, drawn beside the inventory window
 * (`InventoryPetHolidayConfirmView`): it stays up whatever happens to the page under it, as Flash's,
 * disposed only with `PetsView`, does.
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
import { usePetImageTexture } from '#base/hooks';
import { TemplateItem, TemplateWindows } from '#base/theme';
import { RarityItemGridOverlayView } from '#base/views/shared/RarityItemGridOverlayView';

import { InventoryPage, InventoryPageContext, inventoryPagePath, inventoryPageState, inventoryTemplateId, inventoryThumbLook, NO_INVENTORY_PAGE } from './inventoryPage';
import { INVENTORY_PET_HOLIDAY_CONFIRM_TEMPLATE } from './InventoryPetHolidayConfirmView';
import { InventoryPetImage } from './InventoryPetImage';
import { getInventoryPetImageRequest } from './inventoryPetImageRequest';
import { INVENTORY_PET_FILTER_ALL, INVENTORY_PET_LOCATION_ANYWHERE, INVENTORY_PET_LOCATION_TEXTS, inventoryPetLocationOf, isInventoryPetRarityFilterEnabled, passesInventoryPetFilter } from './inventoryPetsFilter';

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

/** `inventory_thumb_xml`'s `bitmap` (40x40): the picture is centred in it. */
const THUMB_SIZE = 40;

/**
 * Build 136's `updatePreview`: the buttons stand 4 above `preview_container`'s bottom and 4 apart,
 * `preview_info` 5 above the lowest button shown. `preview_text` (the name) stands 2 above
 * `preview_image`, which is as high as the picture up to 152, and the two are placed as high as 32
 * - never above the grid's top - so `preview_description` ends 1 above `preview_info` (the lowest
 * button while that is hidden); the description goes no higher than build 128's place, 24 above the
 * lowest button and above `preview_info` while that shows, nor below that 1-gap place.
 */
const PREVIEW_BOTTOM_MARGIN = 4;
const PREVIEW_BUTTON_GAP = 4;
const PREVIEW_INFO_GAP = 5;
const PREVIEW_DESCRIPTION_GAP = 24;
const PREVIEW_DESCRIPTION_BOTTOM_GAP = 1;
const PREVIEW_TEXT_GAP = 2;
const PREVIEW_TOP_MAX = 32;
const PREVIEW_IMAGE_MAX_HEIGHT = 152;

const page = (name?: string) => inventoryPagePath('pets', name);

/**
 * Build 136's `updatePreview`, after the captions and visibilities are set: the panel stacked up
 * from its bottom, the name and picture placed by the picture's height (1 with no pet, as Flash's
 * empty bitmap).
 */
const arrangePreview = (pictureHeight: number) => ({ find }: TemplateWindows) => {
    const grid = find(page('grid'));
    const container = find(page('preview_container'));
    const name = find(page('preview_text'));
    const image = find(page('preview_image'));
    const description = find(page('preview_description'));
    const info = find(page('preview_info'));
    const place = find(page('place_button'));
    const retire = find(page('retire_pet_button'));

    if (!grid || !container || !name || !image || !description || !info || !place || !retire) return;

    const bottom = container.height - PREVIEW_BOTTOM_MARGIN;

    retire.setY(bottom - retire.height);
    place.setY((retire.visible ? (retire.y - PREVIEW_BUTTON_GAP) : bottom) - place.height);

    const lowest = place.visible ? place.y : bottom;

    info.setY(lowest - PREVIEW_INFO_GAP - info.height);

    const highestDescriptionY = lowest - PREVIEW_DESCRIPTION_GAP - (info.visible ? info.height : 0);
    const lowestDescriptionY = (info.visible ? info.y : lowest) - description.height - PREVIEW_DESCRIPTION_BOTTOM_GAP;
    const imageHeight = Math.min(PREVIEW_IMAGE_MAX_HEIGHT, pictureHeight);
    const nameHeight = name.height + PREVIEW_TEXT_GAP;

    name.setY(Math.max(grid.y, Math.min(PREVIEW_TOP_MAX, lowestDescriptionY - imageHeight - nameHeight)));
    image.setY(name.y + nameHeight);
    description.setY(Math.max(highestDescriptionY, Math.min(image.y + imageHeight, lowestDescriptionY)));
    image.setHeight(Math.min(PREVIEW_IMAGE_MAX_HEIGHT, Math.max(1, description.y - image.y)));
};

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
    const [ typeFilter, setTypeFilter ] = useState(INVENTORY_PET_FILTER_ALL);
    const [ rarityFilter, setRarityFilter ] = useState(INVENTORY_PET_FILTER_ALL);
    // `filter.location`'s selection (`obf_v1A2`).
    const [ locationFilter, setLocationFilter ] = useState(INVENTORY_PET_LOCATION_ANYWHERE);
    // The `filter` box's caption, and the search term the last update read from it (`getSearchTerm`).
    const [ filterCaption, setFilterCaption ] = useState('');
    const [ searchTerm, setSearchTerm ] = useState('');
    // The thumb held down, so leaving it is a drag (`PetsGridItem.eventHandler`).
    const heldPet = useRef(-1);

    useEffect(() => {
        if (active) checkPetInventoryInitialization(send);
    }, [ active, send ]);

    // `getAvailableTypeFilterIds`: "all", then the owned types in ascending order.
    const typeIds = [ INVENTORY_PET_FILTER_ALL, ...[ ...new Set(pets.map(pet => pet.figureData.typeId)) ].sort((a, b) => a - b) ];
    const shownType = typeIds.includes(typeFilter) ? typeFilter : INVENTORY_PET_FILTER_ALL;
    // `isRarityFilterEnabled` / `getAvailableRarityFilterIds`: "all", then the monster plants' levels.
    const rarityEnabled = isInventoryPetRarityFilterEnabled(shownType);
    const rarityIds = [ INVENTORY_PET_FILTER_ALL, ...[ ...new Set(pets.filter(pet => (pet.figureData.typeId === PetType.MONSTERPLANT) && (pet.rarityLevel >= 0)).map(pet => pet.rarityLevel)) ].sort((a, b) => a - b) ];
    const shownRarity = (rarityEnabled && rarityIds.includes(rarityFilter)) ? rarityFilter : INVENTORY_PET_FILTER_ALL;

    const typeLabel = (typeId: number) => t(`pet.type.${typeId}`);

    const filter = { location: locationFilter, typeId: shownType, rarityLevel: shownRarity, searchTerm };
    const visiblePets = pets.filter(pet => passesInventoryPetFilter(pet, filter, typeLabel));

    // `updateGrid`: a selection the grid no longer shows goes to its first pet (`selectFirst`), or to
    // none while it shows none - so the first is selected once the filters show pets again.
    const selectedPet = visiblePets.find(pet => pet.id === selectedPetId);
    const firstVisibleId = visiblePets[0]?.id ?? -1;

    useEffect(() => {
        if (active && !selectedPet && (firstVisibleId !== selectedPetId)) selectPet(firstVisibleId);
    }, [ active, selectedPet, firstVisibleId, selectedPetId, selectPet ]);

    // `updatePreview`'s `getPetImage`: the picture the preview is laid out by.
    const previewDirection = (selectedPet?.figureData.typeId === PetType.MONSTERPLANT) ? MONSTERPLANT_DIRECTION : PREVIEW_DIRECTION;
    const previewTexture = usePetImageTexture((active && selectedPet) ? getInventoryPetImageRequest(selectedPet, previewDirection, false) : undefined);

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
                                placeInventoryPetToRoom(send, pet.id, true);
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

    // `updatePreview`: where the pet is, for a pet in a room. A room the list gave no name for is this
    // room (the model's own word for a pet the session has) or one named by its number.
    const petRoom = selectedPet?.room ?? null;
    const inCurrentRoom = !!petRoom && (petRoom.id === currentRoomId);
    const inRoomText = t('inventory.pets.inroom', 'In room');
    const previewInfo = !petRoom ? '' : (petRoom.name || (inCurrentRoom ? inRoomText : `${inRoomText} (#${petRoom.id})`));
    // `unk_19da8c` builds nothing without its layout.
    const holidayTemplateLoaded = !!templates[INVENTORY_PET_HOLIDAY_CONFIRM_TEMPLATE];

    /** `startPlacingHandler`: the picture pressed places the pet, as a click on `place_button` does for one in the inventory. */
    const placeSelectedPet = () => selectedPet && placeInventoryPetToRoom(send, selectedPet.id);

    return {
        state: inventoryPageState(listInitialized, pets.length),
        bindings: {
            [page('options_container')]: { visible: showContent },
            [page('filter.rarity')]: {
                visible: showContent,
                // `getRarityFilterLabel`: "all" is a text, a level its number.
                options: rarityIds.map(rarity => ((rarity === INVENTORY_PET_FILTER_ALL) ? t('inventory.pets.filter.rarity.all') : String(rarity))),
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
                options: typeIds.map(typeId => ((typeId === INVENTORY_PET_FILTER_ALL) ? t('inventory.pets.filter.type.all', 'All types') : typeLabel(typeId))),
                selection: Math.max(0, typeIds.indexOf(shownType)),
                onSelect: (index) => {
                    setTypeFilter(typeIds[index]);
                    update();
                },
            },
            // `init` / `WE_SELECTED` on `filter.location`.
            [page('filter.location')]: {
                options: INVENTORY_PET_LOCATION_TEXTS.map(([ key, text ]) => t(key, text)),
                selection: locationFilter,
                onSelect: (index) => {
                    setLocationFilter(inventoryPetLocationOf(index));
                    update();
                },
            },

            [page('preview_text')]: { caption: selectedPet?.name ?? '' },
            [page('preview_image')]: {
                onPointerDown: placeSelectedPet,
                children: selectedPet && (
                    <InventoryPetImage
                        key={selectedPet.id}
                        pet={selectedPet}
                        direction={previewDirection}
                        texture={previewTexture}
                    />
                ),
            },
            [page('preview_description')]: { caption: selectedPet ? typeLabel(selectedPet.figureData.typeId) : '' },
            [page('preview_info')]: { visible: !!petRoom, caption: previewInfo },
            [page('place_button')]: {
                visible: !!selectedPet && !inCurrentRoom,
                caption: petRoom ? t('inventory.pets.goto.your.pet', 'Go to your pet') : t('inventory.pets.placetoroom', 'Place in room'),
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
                caption: t('inventory.pets.sendtoholiday.button', 'Send to holiday'),
                onPointerTap: () => selectedPet && holidayTemplateLoaded && askToRetireInventoryPet(selectedPet.id),
            },
        },
        arrange: arrangePreview(previewTexture?.height ?? 1),
    };
};
