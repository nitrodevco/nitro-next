// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { WiredClickFurniOption } from './Data/WiredClickFurniOption';
import { WiredClickUserOption } from './Data/WiredClickUserOption';

export type WiredClickSettingsMessageType = {
    userOption: WiredClickUserOption;
    furniOption: WiredClickFurniOption;
};

/** The room's wired changed what clicks do. */
export class WiredClickSettingsMessage implements IIncomingPacket<WiredClickSettingsMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredClickSettingsMessageType {
        const userOption: WiredClickUserOption = wrapper.readInt();
        const furniOption: WiredClickFurniOption = wrapper.readInt();

        return { userOption, furniOption };
    }
}
