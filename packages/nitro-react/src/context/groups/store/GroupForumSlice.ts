import type { IExtendedForumData, IForumData, IPostMessage, IThreadData } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

/** `listCode` 0 active, 1 popular, 2 the user's groups. */
export interface GroupForumsList {
    listCode: number;
    totalAmount: number;
    startIndex: number;
    forums: IForumData[];
}

export interface GroupForumThreadsList {
    totalThreads: number;
    startIndex: number;
    threads: IThreadData[];
}

export interface GroupForumMessagesList {
    threadId: number;
    totalMessages: number;
    startIndex: number;
    messages: IPostMessage[];
    /** The messages after it are drawn as unread. */
    lastReadIndex: number;
}

/**
 * A forums list, a forum's threads or a thread's messages, each with the lists it came through,
 * which its back button returns to.
 */
export type GroupForumView =
    | { kind: 'forums'; forums: GroupForumsList }
    | { kind: 'threads'; forums: GroupForumsList | undefined; forum: IExtendedForumData; threads: GroupForumThreadsList }
    | { kind: 'messages'; forums: GroupForumsList | undefined; forum: IExtendedForumData; threads: GroupForumThreadsList; messages: GroupForumMessagesList };

/**
 * A new thread (no `thread`) or a reply to one, with the message it quotes when it came from a
 * message's reply button. `key` is bumped each time the window is opened or focused on another post,
 * so its fields start again.
 */
export interface GroupForumCompose {
    key: number;
    forum: IExtendedForumData;
    thread: IThreadData | undefined;
    quote: IPostMessage | undefined;
    /** The post is sent and the window waits for its answer, its fields disabled. */
    posting: boolean;
    x: number;
    y: number;
}

export interface GroupForumSettings {
    key: number;
    forum: IExtendedForumData;
    x: number;
    y: number;
}

/**
 * What the forum commands remember (`groupForumCommands`), kept here rather than in their module so
 * the store's reset clears it with the window. Nothing renders from it.
 */
export interface GroupForumSession {
    requestedForumsListCode: number;
    requestedGroupId: number;
    forumData: IExtendedForumData | undefined;
    threadId: number;
    lastReadMessageId: number;
    forumsList: GroupForumsList | undefined;
    threadsList: GroupForumThreadsList | undefined;
    lastReadMessageIndexByThread: ReadonlyMap<number, number>;
    goToThreadId: number;
    goToMessageIndex: number;
    /** `getTimer()` when the last post was sent; a cooldown runs from it. */
    lastPostTime: number;
    /** The compose and settings windows open beside it. */
    forumWindowRect: { x: number; y: number; width: number };
    composeKey: number;
}

/** `lastPostTime` starts a whole cooldown back. */
export const createGroupForumSession = (postCooldownMs: number): GroupForumSession => ({
    requestedForumsListCode: -1,
    requestedGroupId: -1,
    forumData: undefined,
    threadId: 0,
    lastReadMessageId: 0,
    forumsList: undefined,
    threadsList: undefined,
    lastReadMessageIndexByThread: new Map(),
    goToThreadId: -1,
    goToMessageIndex: -1,
    lastPostTime: -postCooldownMs,
    forumWindowRect: { x: 0, y: 0, width: 0 },
    composeKey: 0,
});

/** The wait between two posts. */
export const GROUP_FORUM_POST_COOLDOWN_MS = 30000;

/**
 * The group forum: the unread count the toolbar shows on the me menu, and what the forum window
 * shows while open.
 */
type State = {
    unreadForumsCount: number;
    /** `undefined` while the window is closed. */
    forumView: GroupForumView | undefined;
    /** `undefined` while closed; they outlive the main window. */
    forumCompose: GroupForumCompose | undefined;
    forumSettings: GroupForumSettings | undefined;
    forumSession: GroupForumSession;
};

type Actions = {
    setUnreadForumsCount: (count: number) => void;
    setForumView: (forumView: GroupForumView | undefined) => void;
    setForumCompose: (forumCompose: GroupForumCompose | undefined) => void;
    setForumSettings: (forumSettings: GroupForumSettings | undefined) => void;
    patchForumSession: (patch: Partial<GroupForumSession>) => void;
};

export const GroupForumSliceInitialState: State = {
    unreadForumsCount: 0,
    forumView: undefined,
    forumCompose: undefined,
    forumSettings: undefined,
    forumSession: createGroupForumSession(GROUP_FORUM_POST_COOLDOWN_MS),
};

export type GroupForumSlice = State & Actions;

export const createGroupForumSlice: StateCreator<GroupForumSlice, [], [], GroupForumSlice> = set => ({
    ...GroupForumSliceInitialState,
    setUnreadForumsCount: unreadForumsCount => set({ unreadForumsCount }),
    setForumView: forumView => set({ forumView }),
    setForumCompose: forumCompose => set({ forumCompose }),
    setForumSettings: forumSettings => set({ forumSettings }),
    patchForumSession: patch => set(state => ({ forumSession: { ...state.forumSession, ...patch } })),
});
