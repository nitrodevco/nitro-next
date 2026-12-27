import { IIncomingPacket, IMessageDataWrapper, IRoomChatSettings } from '@nitrodevco/nitro-api';

import { RoomChatSettingsParser } from '../../Navigator/Data/RoomChatSettingsParser';

export type RoomChatSettingsMessageType = {
    chat: IRoomChatSettings;
};

/**
 * Sent when the settings of the room the user is in change: the same payload
 * `GetGuestRoomResultMessage` carries (only the flood sensitivity in the current client).
 */
export class RoomChatSettingsMessage implements IIncomingPacket<RoomChatSettingsMessageType> {
    public parse(wrapper: IMessageDataWrapper): RoomChatSettingsMessageType {
        const packet: RoomChatSettingsMessageType = {
            chat: RoomChatSettingsParser(wrapper),
        };

        return packet;
    }
}
