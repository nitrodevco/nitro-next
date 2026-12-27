import { useStore } from 'zustand';

import { ChatHistoryStore, chatHistoryStore } from './store/ChatHistoryStore';

/** Select one field per call. */
export function useChatHistoryStore<T>(selector: (state: ChatHistoryStore) => T) {
    return useStore(chatHistoryStore, selector);
}
