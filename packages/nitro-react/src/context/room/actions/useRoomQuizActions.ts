/** `RoomQuizSlice`'s actions, read off the store once: a component using these re-renders for nothing. */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    startQuiz: state.startQuiz,
    tickQuiz: state.tickQuiz,
    setQuizAnswered: state.setQuizAnswered,
    finishQuiz: state.finishQuiz,
    addQuizAnswer: state.addQuizAnswer,
    removeQuizAnswer: state.removeQuizAnswer,
    closeQuiz: state.closeQuiz,
};

export const useRoomQuizActions = () => actions;
