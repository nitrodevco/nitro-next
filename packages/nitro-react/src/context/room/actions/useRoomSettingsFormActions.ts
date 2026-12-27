/**
 * `RoomSettingsFormSlice`'s actions, read off the store once: a component using these re-renders for
 * nothing.
 */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    setRoomSettingsForm: state.setRoomSettingsForm,
    updateRoomSettingsForm: state.updateRoomSettingsForm,
    setRoomSettingsFormError: state.setRoomSettingsFormError,
    setRoomSettingsFormSaving: state.setRoomSettingsFormSaving,
    setRoomControllers: state.setRoomControllers,
    addRoomController: state.addRoomController,
    removeRoomController: state.removeRoomController,
    setRoomBannedUsers: state.setRoomBannedUsers,
    removeRoomBannedUser: state.removeRoomBannedUser,
};

export const useRoomSettingsFormActions = () => actions;
