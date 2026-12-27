/**
 * The games window (`HabboGameManager`, `GamesMainViewController`, `GameLobbyWindowCtrl`, and
 * `SnowWarEngine`'s account and lobby state).
 * - The games icon asks the directory and the token offers. A directory status `0` blocks the play
 *   button for its `blockLength`, toggles the window and sets the games left.
 * - Every subscription status asks the account game status of game type 0; outside a lobby, and with
 *   the game centre off, it shows the open window's quick play part again.
 * - A created lobby opens the lobby part. The lobby's cancel leaves the game and goes back to quick
 *   play (game centre off) or closes the window; a cancelled game goes back to quick play.
 * - A started game whose type is not 0 is a server room game whose players are sent to a room, so
 *   the window closes. This is inferred: Flash knows game type 0 only.
 *
 * Not ported: the game type 0 arena.
 */
import type { Game2GameDirectoryStatusMessageType, IGameLobbyData, IGameLobbyPlayerData } from '@nitrodevco/nitro-packets';
import {
    EventLogComposer,
    Game2CheckGameDirectoryStatusComposer,
    Game2GetAccountGameStatusComposer,
    Game2LeaveGameComposer,
    Game2QuickJoinGameComposer,
    GetSnowWarGameTokensOfferComposer,
} from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { gameCenterStore, GameLobbyView, GameLobbyWaitText } from '#base/context/game-center';
import { configBoolean, systemStore } from '#base/context/system';
import { ClientGates, hasClientGate } from '#base/context/user';

import { openClubCenter } from '../catalog/catalogClubCommands';
import { buySnowWarTokensOffer } from '../game-tokens/gameTokensCommands';

/** Each instruction page's animation. */
export const GAME_INSTRUCTION_PAGES = [ { prefix: 'move_', frames: 4 }, { prefix: 'throw_1_', frames: 4 }, { prefix: 'throw_2_', frames: 5 }, { prefix: 'throw_3_', frames: 5 }, { prefix: 'balls_', frames: 5 } ];

/** In milliseconds. */
export const GAME_INSTRUCTION_FRAME_LENGTH = 1000;

/** The play button's colours, unblocked and blocked. */
export const GAME_PLAY_BUTTON_COLOR = 0x55CC00;
export const GAME_PLAY_BUTTON_BLOCKED_COLOR = 0xCCCCCC;

/** The "games left" text colours, for none left and some. */
export const GAMES_LEFT_NONE_COLOR = 0xFF0000;
export const GAMES_LEFT_COLOR = 0x1077AC;

/** The three buy buttons and the localization id of the offer each buys. */
export const GAME_TOKEN_BUTTONS: Record<string, string> = {
    btn_more_games_10: 'GET_SNOWWAR_TOKENS',
    btn_more_games_100: 'GET_SNOWWAR_TOKENS2',
    btn_more_games_300: 'GET_SNOWWAR_TOKENS3',
};

/** The game type that the games left count and the account status are for. */
const SNOWWAR_GAME_TYPE = 0;

/** By the reason in `Game2JoiningGameFailedMessage`. */
const JOINING_FAILED_TEXTS: Record<number, string> = {
    2: 'snowwar.error.duplicate_machineid',
    6: 'snowwar.error.has_active_instance',
    7: 'snowwar.error.has_active_instance',
    8: 'snowwar.error.no_free_games_left',
};

export const isGameCenterEnabled = () => configBoolean('game.center.enabled') || (configBoolean('game.center.enabled.forStaff') && hasClientGate(ClientGates.GameCenterForStaff));

const logGameEvent = (send: Send, action: string) => send(new EventLogComposer({ event: 'GameFramework', data: 'SnowStorm', action, extraString: '', extraInt: gameCenterStore.getState().freeGamesLeft }));

/** The one alert dialog, replaced by the next. */
let alertId: number | undefined;

/** Replaces the previous alert. */
const alert = (key: string) => {
    const { closeDialog, interpolate, showAlert } = systemStore.getState();

    if (alertId !== undefined) closeDialog(alertId);

    alertId = showAlert('SnowWar Alert', interpolate(`\${${key}}`), { onClose: () => (alertId = undefined) });
};

// The play block.

/** The block's one-second timer and the ticks it has left. */
let blockTimer: ReturnType<typeof setInterval> | undefined;

const disposeBlockCounter = () => {
    if (blockTimer !== undefined) clearInterval(blockTimer);

    blockTimer = undefined;
    gameCenterStore.getState().setBlockSeconds(0);
};

/** Blocks the play button for `seconds`, counted down each second. */
export const changeGameBlockStatus = (seconds: number) => {
    if (seconds <= 0) return;

    gameCenterStore.getState().setBlockSeconds(seconds);

    if (blockTimer !== undefined) return;

    let ticks = seconds;

    blockTimer = setInterval(() => {
        const { blockSeconds, setBlockSeconds } = gameCenterStore.getState();

        if (blockSeconds > 0) setBlockSeconds(blockSeconds - 1);
        if (gameCenterStore.getState().blockSeconds <= 0) disposeBlockCounter();
        else if (--ticks <= 0) {
            clearInterval(blockTimer);
            blockTimer = undefined;
        }
    }, 1000);
};

// The lobby (`GameLobbyWindowCtrl`).

/** The lobby's countdown, ticking each second. */
let countdownTimer: ReturnType<typeof setInterval> | undefined;

/** The countdown, else the queue position, else waiting for players. */
const waitText = (countdown: number, queuePosition: number): GameLobbyWaitText => {
    if (countdown >= 0) return { key: 'snowwar.lobby_game_start_countdown', parameters: { seconds: String(countdown) } };
    if (queuePosition >= 0) return { key: 'snowwar.lobby_arena_queue_position', parameters: { position: String(queuePosition) } };

    return { key: 'snowwar.lobby_waiting_for_more_players' };
};

const updateLobbyDialog = (update: Partial<GameLobbyView> = {}) => {
    const { lobby, updateLobby } = gameCenterStore.getState();

    if (!lobby) return;

    const next = { ...lobby, ...update };

    updateLobby({ ...update, waitText: waitText(next.countdown, next.queuePosition) });
};

const disposeCountdownTimer = () => {
    if (countdownTimer !== undefined) clearInterval(countdownTimer);

    countdownTimer = undefined;
    gameCenterStore.getState().updateLobby({ countdown: -1 });
};

/** `leave` sends `Game2LeaveGame`. */
const closeLobby = (send: Send, leave: boolean) => {
    if (leave) send(new Game2LeaveGameComposer({}));

    disposeCountdownTimer();
    gameCenterStore.getState().updateLobby({ queuePosition: -1 });
};

const startLobbyCountdown = (seconds: number) => {
    disposeCountdownTimer();
    updateLobbyDialog({ countdown: seconds });

    let ticks = seconds;

    countdownTimer = setInterval(() => {
        const countdown = gameCenterStore.getState().lobby?.countdown ?? -1;

        if (countdown > 0) updateLobbyDialog({ countdown: countdown - 1 });
        if (--ticks <= 0) {
            clearInterval(countdownTimer);
            countdownTimer = undefined;
        }
    }, 1000);
};

// The window (`GamesMainViewController`).

/** Shown and centred, its quick play part hidden until `openMainWindow` shows it. */
const createWindow = () => gameCenterStore.getState().setWindow({ open: true, visible: true, quickPlayVisible: false, instructions: false });

/** The window, its lobby and the instructions' animation. */
const disposeViews = () => {
    if (countdownTimer !== undefined) clearInterval(countdownTimer);

    countdownTimer = undefined;

    const { setLobby, setWindow } = gameCenterStore.getState();

    setLobby(undefined);
    setWindow({ open: false, visible: false, quickPlayVisible: false, instructions: false });
};

/** Shows quick play over the lobby, building the window first if `create`. */
export const openGamesMainWindow = (create: boolean) => {
    const { open, lobby, setWindow, updateLobby } = gameCenterStore.getState();

    if (!open && !create) return;
    if (!open) createWindow();
    if (lobby) updateLobby({ visible: false });

    setWindow({ quickPlayVisible: true });
};

export const toggleGamesMainWindow = () => {
    const { open, visible, setWindow } = gameCenterStore.getState();

    if (open) setWindow({ visible: !visible });
    else openGamesMainWindow(true);
};

/** An open lobby is closed, leaving its game with `leave`. */
export const closeGamesMainWindow = (send: Send, leave: boolean) => {
    if (gameCenterStore.getState().lobby?.visible) closeLobby(send, leave);

    disposeViews();
};

/** Its players are cleared when it was shown before. */
const openGameLobbyWindow = (levelName: string, numberOfTeams: number, maxNumberOfPlayers: number) => {
    const { open, lobby, setLobby, setWindow } = gameCenterStore.getState();

    if (!open) createWindow();

    if (!lobby) setLobby({ levelName, numberOfTeams, maxNumberOfPlayers, players: [], countdown: -1, queuePosition: -1, waitText: waitText(-1, -1), visible: false });
    // The grid keeps the slots made for the first lobby's `maxNumberOfPlayers`.
    else gameCenterStore.getState().updateLobby({ levelName, numberOfTeams, maxNumberOfPlayers, players: [] });

    setWindow({ quickPlayVisible: false });
    gameCenterStore.getState().updateLobby({ visible: true });
};

export const showGameInstructions = (instructions: boolean) => gameCenterStore.getState().setWindow({ instructions });

/** The page wraps around the five. */
export const showGameInstructionPage = (page: number) => {
    const count = GAME_INSTRUCTION_PAGES.length;

    gameCenterStore.getState().setWindow({ instructionPage: ((page % count) + count) % count, instructions: true });
};

/** A quick game while games are left, the token offer otherwise. */
export const playGame = (send: Send) => {
    if (gameCenterStore.getState().freeGamesLeft !== 0) {
        send(new Game2QuickJoinGameComposer({}));

        return;
    }

    buySnowWarTokensOffer(send, 'GET_SNOWWAR_TOKENS');
    logGameEvent(send, 'gameFramework.onPlay.clicked.frontView');
};

export const buyGameTokens = (send: Send, button: string) => {
    const localizationId = GAME_TOKEN_BUTTONS[button];

    if (!localizationId) return;

    buySnowWarTokensOffer(send, localizationId);
    logGameEvent(send, 'gameFramework.buyTokens.clicked.frontView');
};

export const openGamesClubCenter = (send: Send) => {
    openClubCenter(send);
    logGameEvent(send, 'gameFramework.getVip.clicked.frontView');
};

/** Leaves the game, then goes back to quick play or, with the game centre on, closes the window. */
export const cancelGameLobby = (send: Send) => {
    closeLobby(send, true);

    if (!isGameCenterEnabled()) openGamesMainWindow(true);
    else closeGamesMainWindow(send, true);
};

// The messages.

/** The toolbar's games icon. */
export const checkGameDirectory = (send: Send) => {
    send(new Game2CheckGameDirectoryStatusComposer({}));
    send(new GetSnowWarGameTokensOfferComposer({}));
};

/** Game type 0 only. */
const setGamesLeft = (gameTypeId: number, hasUnlimitedGames: boolean, freeGamesLeft: number) => {
    if (gameTypeId !== SNOWWAR_GAME_TYPE) return;

    gameCenterStore.getState().setAccount({ hasUnlimitedGames, freeGamesLeft });
};

export const onGameDirectoryStatus = (data: Game2GameDirectoryStatusMessageType) => {
    if (data.status !== 0) return;

    changeGameBlockStatus(data.blockLength);
    gameCenterStore.getState().setAccount({ gamesPlayed: data.gamesPlayed });
    toggleGamesMainWindow();
    setGamesLeft(SNOWWAR_GAME_TYPE, data.freeGamesLeft === -1, data.freeGamesLeft);
};

export const onAccountGameStatus = (gameTypeId: number, freeGamesLeft: number) => setGamesLeft(gameTypeId, freeGamesLeft === -1, freeGamesLeft);

export const onGamesSubscriptionStatus = (send: Send) => {
    send(new Game2GetAccountGameStatusComposer({ gameTypeId: SNOWWAR_GAME_TYPE }));

    if (gameCenterStore.getState().lobby?.visible) return;
    if (!isGameCenterEnabled()) openGamesMainWindow(false);
};

const arenaName = (lobby: IGameLobbyData) => {
    const key = `snowwar.field.name.${lobby.fieldType}`;

    return systemStore.getState().getLocalizationValue(key, key);
};

/** A player not yet in the lobby is added last. */
const addLobbyPlayer = (player: IGameLobbyPlayerData) => {
    const lobby = gameCenterStore.getState().lobby;

    if (!lobby || lobby.players.some(x => x.userId === player.userId)) return;

    updateLobbyDialog({ players: [ ...lobby.players, player ] });
};

export const onGameLobbyCreated = (lobby: IGameLobbyData) => {
    openGameLobbyWindow(arenaName(lobby), lobby.numberOfTeams, lobby.maximumPlayers);

    for (const player of lobby.players) addLobbyPlayer(player);

    updateLobbyDialog();
};

export const onGameUserJoined = (player: IGameLobbyPlayerData) => addLobbyPlayer(player);

export const onGameUserLeft = (userId: number) => {
    const lobby = gameCenterStore.getState().lobby;

    if (lobby) updateLobbyDialog({ players: lobby.players.filter(x => x.userId !== userId) });
};

export const onGameLobbyCounterStart = (seconds: number) => {
    if (gameCenterStore.getState().lobby) startLobbyCountdown(seconds);
};

export const onGameLobbyCounterStop = () => {
    if (!gameCenterStore.getState().lobby) return;

    disposeCountdownTimer();
    updateLobbyDialog();
};

/** Kept for the next `updateDialog`. */
export const onGameInArenaQueue = (position: number) => gameCenterStore.getState().updateLobby({ queuePosition: position });

/** Quick play again in an open window. */
export const onGameCancelled = () => openGamesMainWindow(false);

/** For a room game (see the header). */
export const onGameStarted = (send: Send, lobby: IGameLobbyData) => {
    if (lobby.gameType !== SNOWWAR_GAME_TYPE) closeGamesMainWindow(send, false);
};

export const onJoiningGameFailed = (reason: number) => alert(JOINING_FAILED_TEXTS[reason] ?? 'snowwar.error.generic');

export const onStartingGameFailed = () => alert('snowwar.error.generic');
