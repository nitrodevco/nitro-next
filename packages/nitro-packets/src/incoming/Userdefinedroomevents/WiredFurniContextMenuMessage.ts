// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IWiredContextMenuOption, WiredContextMenuParser } from './Data/WiredContextMenuParser';

/**
 * Build 140's `UnknownMessageEvent_6b0a54` (parser `UnknownClass_9675e3`): the options the room's
 * wired give a furni that was clicked. The header is the port's own (7785).
 */
export type WiredFurniContextMenuMessageType = {
    furniId: number;
    menu: IWiredContextMenuOption[];
};

export class WiredFurniContextMenuMessage implements IIncomingPacket<WiredFurniContextMenuMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredFurniContextMenuMessageType {
        return { furniId: wrapper.readInt(), menu: WiredContextMenuParser(wrapper) };
    }
}
