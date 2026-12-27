// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IWiredUi, WiredUiParser } from './Data/WiredUiParser';

/** A wired UI furni's contents, for its editor. The header is the port's own (7771). */
export type WiredUiEditorMessageType = {
    ui: IWiredUi;
};

export class WiredUiEditorMessage implements IIncomingPacket<WiredUiEditorMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredUiEditorMessageType {
        return { ui: WiredUiParser(wrapper) };
    }
}
