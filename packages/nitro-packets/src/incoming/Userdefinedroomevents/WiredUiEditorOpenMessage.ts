// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownMessageEvent_fe2342`: a wired UI furni was opened for editing; the client asks for its contents with `GetWiredUiEditorComposer`.
 * The header is the port's own (7770).
 */
export type WiredUiEditorOpenMessageType = {
    furniId: number;
};

export class WiredUiEditorOpenMessage implements IIncomingPacket<WiredUiEditorOpenMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredUiEditorOpenMessageType {
        return {
            furniId: wrapper.readInt(),
        };
    }
}
