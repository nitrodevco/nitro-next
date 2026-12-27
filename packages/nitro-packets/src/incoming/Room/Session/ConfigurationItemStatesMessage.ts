// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * What the room's wired configuration items switch on for everyone in it. Older servers send fewer
 * booleans, so every flag after the first is read only while bytes remain and is `false` otherwise.
 */
export type ConfigurationItemStatesMessageType = {
    isHanditemControlBlocked: boolean;
    chooserDisabled: boolean;
    freeFurniMovementsEnabled: boolean;
    invisibleFurni: boolean;
    /** Nobody may take photos here, so an open camera closes. */
    cameraDisabled: boolean;
};

export class ConfigurationItemStatesMessage implements IIncomingPacket<ConfigurationItemStatesMessageType> {
    public parse(wrapper: IMessageDataWrapper): ConfigurationItemStatesMessageType {
        const packet: ConfigurationItemStatesMessageType = {
            isHanditemControlBlocked: wrapper.readBoolean(),
            chooserDisabled: false,
            freeFurniMovementsEnabled: false,
            invisibleFurni: false,
            cameraDisabled: false,
        };

        if (wrapper.bytesAvailable) packet.chooserDisabled = wrapper.readBoolean();
        if (wrapper.bytesAvailable) packet.freeFurniMovementsEnabled = wrapper.readBoolean();
        if (wrapper.bytesAvailable) packet.invisibleFurni = wrapper.readBoolean();
        // The next flag is read and thrown away.
        if (wrapper.bytesAvailable) wrapper.readBoolean();
        if (wrapper.bytesAvailable) packet.cameraDisabled = wrapper.readBoolean();

        return packet;
    }
}
