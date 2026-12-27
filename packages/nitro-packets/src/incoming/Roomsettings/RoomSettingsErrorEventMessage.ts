// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type RoomSettingsErrorEventMessageType = {
    roomId: number;
    errorCode: number;
};

export class RoomSettingsErrorEventMessage implements IIncomingPacket<RoomSettingsErrorEventMessageType> {
    public parse(wrapper: IMessageDataWrapper): RoomSettingsErrorEventMessageType {
        return {
            roomId: wrapper.readInt(),
            errorCode: wrapper.readInt(),
        };
    }
}
