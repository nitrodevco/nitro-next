/** `RoomChatSlice`'s actions, read off the store once: a component using these re-renders for nothing. */
import { roomStore } from '../store/RoomStore';

const state = roomStore.getState();

const actions = {
    addChatBubble: state.addChatBubble,
    removeChatBubble: state.removeChatBubble,
    clearChatBubbles: state.clearChatBubbles,
    setFloodBlock: state.setFloodBlock,
    setChatInputContent: state.setChatInputContent,
    clearChatInputContent: state.clearChatInputContent,
};

export const useRoomChatActions = () => actions;
