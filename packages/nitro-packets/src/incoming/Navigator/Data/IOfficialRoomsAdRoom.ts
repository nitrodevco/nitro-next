// Body filled by hand: the packet sync must not replace it.
import { IRoomInfo } from './RoomSettingsParser';

export interface IOfficialRoomsAdRoom {
    index: number;
    popupCaption: string;
    popupDesc: string;
    showDetails: boolean;
    picText: string;
    picRef: string;
    folderId: number;
    userCount: number;
    type: number;
    tag?: string;
    guestRoomData?: IRoomInfo;
    open?: boolean;
}
