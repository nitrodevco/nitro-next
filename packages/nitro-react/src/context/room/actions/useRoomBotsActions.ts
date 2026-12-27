/** `RoomBotsSlice`'s actions, read off the store once: a component using these re-renders for nothing. */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    setBotSkills: state.setBotSkills,
    openBotSkillConfiguration: state.openBotSkillConfiguration,
    setBotSkillConfigurationData: state.setBotSkillConfigurationData,
    closeBotSkillConfiguration: state.closeBotSkillConfiguration,
    setForcedBotMenuId: state.setForcedBotMenuId,
};

export const useRoomBotsActions = () => actions;
