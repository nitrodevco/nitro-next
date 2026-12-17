// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IWiredUi, WiredUiParser } from './Data/WiredUiParser';

/**
 * Build 140's `UnknownMessageEvent_e360bd` (parser `UnknownClass_39ab65`): a wired UI furni's contents, for its editor.
 * The header is the port's own (7771).
 */
export type WiredUiEditorMessageType = {
    ui: IWiredUi;
};

export class WiredUiEditorMessage implements IIncomingPacket<WiredUiEditorMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredUiEditorMessageType {
        return { ui: WiredUiParser(wrapper) };
    }
}
