import { IGameLobbyPlayerData } from '../../../Data/GameLobbyPlayerDataParser';

export interface IGameLobbyData {
    gameId: number;
    levelName: string;
    gameType: number;
    fieldType: number;
    numberOfTeams: number;
    maximumPlayers: number;
    owningPlayerName: string;
    levelEntryId: number;
    players: IGameLobbyPlayerData[];
}
