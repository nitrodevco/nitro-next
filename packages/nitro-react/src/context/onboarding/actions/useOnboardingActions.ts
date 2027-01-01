/** The new user flow's actions, read off the store once: a component using these re-renders for nothing. */
import { onboardingStore } from '../store/OnboardingStore';

const state = onboardingStore.getState();

const actions = {
    setStep: state.setStep,
    finish: state.finish,
    startEditor: state.startEditor,
    dropEditor: state.dropEditor,
    rollFigure: state.rollFigure,
    chooseGender: state.chooseGender,
    clickPart: state.clickPart,
    selectColor: state.selectColor,
    setStarterRoomCameraStatus: state.setStarterRoomCameraStatus,
    closeStarterRoomCamera: state.closeStarterRoomCamera,
    setNoobLobbyOffer: state.setNoobLobbyOffer,
};

export const useOnboardingActions = () => actions;
