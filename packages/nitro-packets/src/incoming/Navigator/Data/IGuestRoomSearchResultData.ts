// Body filled by hand: the packet sync must not replace it.
import { IOfficialRoomsAdRoom } from './IOfficialRoomsAdRoom';
import { IRoomInfo } from './RoomSettingsParser';

export interface IGuestRoomSearchResultData {
    searchType: number;
    searchParam: string;
    rooms: IRoomInfo[];
    ad?: IOfficialRoomsAdRoom;
}
