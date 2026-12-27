/**
 * The games window store (`GamesMainViewController`): the window and its lobby, with the account's
 * free games, unlimited games and games played. The play block and lobby countdown timers live in
 * `gameCenterCommands`.
 */
import type { IGameLobbyPlayerData } from '@nitrodevco/nitro-packets';
import { createStore } from 'zustand';

/** A text key and its parameters. */
export interface GameLobbyWaitText {
    key: string;
    parameters?: Record<string, string>;
}

export interface GameLobbyView {
    /** The arena's name. */
    levelName: string;
    numberOfTeams: number;
    /** The grid's slot count, fixed once the lobby view is built. */
    maxNumberOfPlayers: number;
    /** By join order. */
    players: IGameLobbyPlayerData[];
    /** Seconds left; `-1` with no countdown running. */
    countdown: number;
    /** `-1` when not queued. */
    queuePosition: number;
    waitText: GameLobbyWaitText;
    visible: boolean;
}

type State = {
    /** The window is built. */
    open: boolean;
    visible: boolean;
    quickPlayVisible: boolean;
    /** Instructions shown instead of the teaser. */
    instructions: boolean;
    /** Kept while windows come and go. */
    instructionPage: number;
    freeGamesLeft: number;
    hasUnlimitedGames: boolean;
    gamesPlayed: number;
    /** Seconds the play button stays blocked; `0` when it is not. */
    blockSeconds: number;
    lobby: GameLobbyView | undefined;
};

type Actions = {
    setWindow: (window: Partial<Pick<State, 'open' | 'visible' | 'quickPlayVisible' | 'instructions' | 'instructionPage'>>) => void;
    setAccount: (account: Partial<Pick<State, 'freeGamesLeft' | 'hasUnlimitedGames' | 'gamesPlayed'>>) => void;
    setBlockSeconds: (blockSeconds: number) => void;
    setLobby: (lobby: GameLobbyView | undefined) => void;
    updateLobby: (update: Partial<GameLobbyView>) => void;
};

export type GameCenterStore = State & Actions;

export const createGameCenterStore = () => createStore<GameCenterStore>()(set => ({
    open: false,
    visible: false,
    quickPlayVisible: false,
    instructions: false,
    instructionPage: 0,
    freeGamesLeft: 0,
    hasUnlimitedGames: false,
    gamesPlayed: 0,
    blockSeconds: 0,
    lobby: undefined,
    setWindow: window => set(window),
    setAccount: account => set(account),
    setBlockSeconds: blockSeconds => set({ blockSeconds }),
    setLobby: lobby => set({ lobby }),
    updateLobby: update => set(state => (state.lobby ? { lobby: { ...state.lobby, ...update } } : {})),
}));

export const gameCenterStore = createGameCenterStore();
