// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IWiredContextMenuOption, WiredContextMenuParser } from './Data/WiredContextMenuParser';

/** The options the room's wired give a furni that was clicked. The header is the port's own (7785). */
export type WiredFurniContextMenuMessageType = {
    furniId: number;
    menu: IWiredContextMenuOption[];
};

export class WiredFurniContextMenuMessage implements IIncomingPacket<WiredFurniContextMenuMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredFurniContextMenuMessageType {
        return { furniId: wrapper.readInt(), menu: WiredContextMenuParser(wrapper) };
    }
}
