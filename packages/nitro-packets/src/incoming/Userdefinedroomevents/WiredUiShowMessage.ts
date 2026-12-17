// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IWiredUi, WiredUiParser } from './Data/WiredUiParser';

/**
 * Build 140's `UnknownMessageEvent_4775d9` (parser `UnknownClass_39ab65`): a wired opens a window for the user.
 * The header is the port's own (7773).
 */
export type WiredUiShowMessageType = {
    ui: IWiredUi;
};

export class WiredUiShowMessage implements IIncomingPacket<WiredUiShowMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredUiShowMessageType {
        return { ui: WiredUiParser(wrapper) };
    }
}
