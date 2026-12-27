// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type RoomSettingsSavedEventMessageType = {
    roomId: number;
};

export class RoomSettingsSavedEventMessage implements IIncomingPacket<RoomSettingsSavedEventMessageType> {
    public parse(wrapper: IMessageDataWrapper): RoomSettingsSavedEventMessageType {
        return {
            roomId: wrapper.readInt(),
        };
    }
}
