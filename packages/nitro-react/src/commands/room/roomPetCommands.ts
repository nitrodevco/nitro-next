/**
 * Pet requests: monsterplant breeding and its waiting confirmation, a pet's commands and info, a
 * dead monsterplant's revival offer, and the pet infostand's rename dialog.
 */
import { FurnitureSpecialType } from '@nitrodevco/nitro-api';
import { BreedPetsComposer, GetPetCommandsComposer, GetPetInfoComposer, RenamePetComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { roomStore } from '#base/context/room';
import { systemStore, translate as t } from '#base/context/system';

/** Ask the other plant's owner, call it off, accept. */
export const BREED_ASK = 0;
export const BREED_CANCEL = 1;
export const BREED_ACCEPT = 2;

/**
 * After proposing to breed your monsterplant with someone else's, a confirm says to wait for them.
 * Ok only closes it; cancelling it (the cancel link or the header close) calls the breeding off. A
 * newer proposal replaces it.
 */
export const showBreedingPetsWaitingConfirmationAlert = (send: Send, petId: number, otherPetId: number) => {
    removeBreedingPetsWaitingConfirmationAlert();

    const { showConfirm, getLocalizationValue } = systemStore.getState();
    const { setPlantBreedingWaitingDialogId } = roomStore.getState();
    const forget = () => setPlantBreedingWaitingDialogId(undefined);

    setPlantBreedingWaitingDialogId(showConfirm(
        getLocalizationValue('breedpets.confirmation.notification.title', 'breedpets.confirmation.notification.title'),
        getLocalizationValue('breedpets.confirmation.notification.text', 'breedpets.confirmation.notification.text'),
        forget,
        {
            onCancel: () => {
                send(new BreedPetsComposer({ state: BREED_CANCEL, petId, otherPetId }));
                forget();
            },
        },
    ));
};

/**
 * The waiting confirmation goes without an answer, when the breeding is called off or a newer one
 * replaces it.
 */
export const removeBreedingPetsWaitingConfirmationAlert = () => {
    const { plantBreedingWaitingDialogId, setPlantBreedingWaitingDialogId } = roomStore.getState();

    if (plantBreedingWaitingDialogId === undefined) return;

    systemStore.getState().closeDialog(plantBreedingWaitingDialogId);
    setPlantBreedingWaitingDialogId(undefined);
};

/** For the training window. */
export const requestPetCommands = (send: Send, petId: number) => send(new GetPetCommandsComposer({ petId }));

/** The pet's level and experience. */
export const requestPetInfo = (send: Send, petId: number) => send(new GetPetInfoComposer({ petId }));

/**
 * Furniture category (`specialtype`) 20 is the monsterplant revival, whose first custom parameter is
 * pet type 16.
 */
const REVIVAL_PET_TYPE = '16';

/** The revival's offer, when the catalogue sells one. */
export const openPetRevivalOffer = () => {
    const { floorItems, showWindow } = systemStore.getState();
    const revival = Object.values(floorItems).find(furniture => (furniture.specialType === FurnitureSpecialType.MonsterplantRevival) && (furniture.customParams.split(' ')[0] === REVIVAL_PET_TYPE) && (furniture.purchaseOfferId >= 0));

    if (revival) showWindow('catalog', { offerId: revival.purchaseOfferId });
};

/**
 * The trimmed name is sent unless it is empty, the pet's own, or a name is already with the server;
 * the dialog then waits.
 */
export const submitPetRename = (send: Send, text: string) => {
    const { petRename, setPetRenamePending } = roomStore.getState();
    const name = text.trim();

    if (!petRename || petRename.pending || !name.length || (name === petRename.name)) return;

    send(new RenamePetComposer({ petId: petRename.petId, name }));
    setPetRenamePending(true);
};

/**
 * For the pet the dialog is waiting on: a name the server took closes it and asks for the pet's info
 * again; a refused one hands the field back on the pet's name, under the alert.
 */
export const onPetRenameResult = (send: Send, petId: number, success: boolean) => {
    const { petRename, closePetRename, setPetRenamePending } = roomStore.getState();

    if (!petRename?.pending || (petRename.petId !== petId)) return;

    if (success) {
        closePetRename();
        requestPetInfo(send, petId);

        return;
    }

    setPetRenamePending(false, true);
    systemStore.getState().showAlert(t('infostand.pet.rename.title', 'Rename pet'), t('infostand.pet.rename.rejected', 'That pet name could not be saved.'));
};
