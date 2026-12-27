// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IWiredUi, WiredUiParser } from './Data/WiredUiParser';

/** A wired opens a window for the user. The header is the port's own (7773). */
export type WiredUiShowMessageType = {
    ui: IWiredUi;
};

export class WiredUiShowMessage implements IIncomingPacket<WiredUiShowMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredUiShowMessageType {
        return { ui: WiredUiParser(wrapper) };
    }
}
