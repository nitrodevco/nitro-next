// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IWiredContextMenuOption, WiredContextMenuParser } from './Data/WiredContextMenuParser';

export type WiredClickUserResponseMessageType = {
    /** The room index of the user that was clicked - what `WiredClickUserComposer` sent. */
    index: number;
    /** Whether the avatar menu should still open; false when a wired handled the click. */
    openMenu: boolean;
    /** The options the room's wired give this user's menu; empty from an older server. */
    menu: IWiredContextMenuOption[];
};

/** The answer to `WiredClickUserComposer`. The avatar menu waits for it before opening. */
export class WiredClickUserResponseMessage implements IIncomingPacket<WiredClickUserResponseMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredClickUserResponseMessageType {
        const index = wrapper.readInt();
        const openMenu = wrapper.readBoolean();

        const menu = wrapper.bytesAvailable ? WiredContextMenuParser(wrapper) : [];

        return { index, openMenu, menu };
    }
}
