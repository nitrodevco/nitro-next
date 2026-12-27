/**
 * The chat history (`ChatHistoryBuffer`): every chat line and room change the client saw, oldest
 * first, kept past the room. An app-wide singleton, as chat arrives whether the tray is open or not.
 */
import { createStore } from 'zustand';

import type { ChatBubbleData } from '#base/chat';
import { twoDigits } from '#base/utils';

export const CHAT_HISTORY_MAX_ENTRIES = 1000;

interface ChatHistoryEntryBase {
    id: number;
    /** `HH:MM:SS` when it came in. */
    time: string;
}

export interface ChatHistoryChatEntry extends ChatHistoryEntryBase {
    kind: 'chat';
    data: ChatBubbleData;
    /** The speaker the line's ignore icon ignores, when it has one. */
    ignore?: ChatHistoryIgnoreTarget;
}

export interface ChatHistoryIgnoreTarget {
    webId: number;
    userName: string;
}

export interface ChatHistoryRoomChangeEntry extends ChatHistoryEntryBase {
    kind: 'roomChange';
    roomName: string;
}

export type ChatHistoryEntry = ChatHistoryChatEntry | ChatHistoryRoomChangeEntry;

interface ChatHistoryState {
    entries: ChatHistoryEntry[];
    /** The tray is open (or opening). */
    open: boolean;
    /** The room's data has been put in as a room change already. */
    roomChangeInserted: boolean;
}

interface ChatHistoryActions {
    insertChat: (data: ChatBubbleData, ignore?: ChatHistoryIgnoreTarget) => void;
    /** The first room data of a room entry is its change line. */
    insertRoomChange: (roomName: string) => void;
    resetRoomChange: () => void;
    toggleOpen: () => void;
    setOpen: (open: boolean) => void;
    reset: () => void;
}

export type ChatHistoryStore = ChatHistoryState & ChatHistoryActions;

export const getChatTimeStampNow = () => {
    const now = new Date();

    return `${twoDigits(now.getHours())}:${twoDigits(now.getMinutes())}:${twoDigits(now.getSeconds())}`;
};

let nextEntryId = 1;

const initialState: ChatHistoryState = { entries: [], open: false, roomChangeInserted: false };

const push = (entries: ChatHistoryEntry[], entry: ChatHistoryEntry) => {
    const next = [ ...entries, entry ];

    return (next.length > CHAT_HISTORY_MAX_ENTRIES) ? next.slice(next.length - CHAT_HISTORY_MAX_ENTRIES) : next;
};

export const createChatHistoryStore = () => createStore<ChatHistoryStore>()(set => ({
    ...initialState,
    insertChat: (data, ignore) => set(x => ({ entries: push(x.entries, { kind: 'chat', id: nextEntryId++, time: getChatTimeStampNow(), data, ignore }) })),
    insertRoomChange: roomName => set((x) => {
        if (x.roomChangeInserted) return x;

        return { roomChangeInserted: true, entries: push(x.entries, { kind: 'roomChange', id: nextEntryId++, time: getChatTimeStampNow(), roomName }) };
    }),
    resetRoomChange: () => set({ roomChangeInserted: false }),
    toggleOpen: () => set(x => ({ open: !x.open })),
    setOpen: open => set({ open }),
    reset: () => set(initialState),
}));

export const chatHistoryStore = createChatHistoryStore();
