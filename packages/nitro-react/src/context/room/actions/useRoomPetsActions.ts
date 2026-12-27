/** `RoomPetsSlice`'s actions, read off the store once: a component using these re-renders for nothing. */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    setPetInfo: state.setPetInfo,
    updatePetInfo: state.updatePetInfo,
    setPetCommands: state.setPetCommands,
    setBreedMenu: state.setBreedMenu,
    setPlantBreeding: state.setPlantBreeding,
    closePlantBreeding: state.closePlantBreeding,
    setPlantBreedingWaitingDialogId: state.setPlantBreedingWaitingDialogId,
    setNestBreeding: state.setNestBreeding,
    setNestBreedingNameRejected: state.setNestBreedingNameRejected,
    setBreedingResult: state.setBreedingResult,
    setNestBreedingSuccess: state.setNestBreedingSuccess,
    openPetRename: state.openPetRename,
    closePetRename: state.closePetRename,
};

export const useRoomPetsActions = () => actions;
