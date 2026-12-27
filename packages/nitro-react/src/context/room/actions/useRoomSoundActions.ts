/** `RoomSoundSlice`'s actions, read off the store once: a component using these re-renders for nothing. */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    setNowPlayingSongId: state.setNowPlayingSongId,
    addMusicMachine: state.addMusicMachine,
    setMusicMachinePlaying: state.setMusicMachinePlaying,
    removeMusicMachine: state.removeMusicMachine,
};

export const useRoomSoundActions = () => actions;
