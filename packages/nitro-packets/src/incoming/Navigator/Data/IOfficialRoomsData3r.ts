// Body filled by hand: the packet sync must not replace it.
import { IRoomInfo } from './RoomSettingsParser';

export interface IOfficialRoomsData3r {
    code: string;
    leaderFigure: string;
    bestRoom: IRoomInfo;
    rooms: unknown[];
}
