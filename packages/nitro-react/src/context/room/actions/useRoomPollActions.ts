/** `RoomPollSlice`'s actions, read off the store once: a component using these re-renders for nothing. */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    offerPoll: state.offerPoll,
    setPollContents: state.setPollContents,
    closePoll: state.closePoll,
    setPollError: state.setPollError,
};

export const useRoomPollActions = () => actions;
