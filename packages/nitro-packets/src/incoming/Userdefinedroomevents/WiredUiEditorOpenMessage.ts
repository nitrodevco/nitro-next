// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * A wired UI furni was opened for editing; the client asks for its contents with
 * `GetWiredUiEditorComposer`. The header is the port's own (7770).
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
