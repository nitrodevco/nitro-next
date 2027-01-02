import { IRoomInfo } from './RoomSettingsParser';

export interface IOfficialRoomsData3r {
    code: string;
    leaderFigure: string;
    bestRoom: IRoomInfo;
    rooms: unknown[];
}
