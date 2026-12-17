/**
 * `RoomSoundSlice`'s actions. Zustand actions are created once and never change, so they are read
 * off the store a single time here rather than subscribed to: a component using these re-renders
 * for nothing.
 */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    setNowPlayingSongId: state.setNowPlayingSongId,
    addMusicMachine: state.addMusicMachine,
    setMusicMachinePlaying: state.setMusicMachinePlaying,
    removeMusicMachine: state.removeMusicMachine,
};

export const useRoomSoundActions = () => actions;
