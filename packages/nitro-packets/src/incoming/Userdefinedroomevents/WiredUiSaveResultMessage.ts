// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** The answer to `SaveWiredUiComposer`. The header is the port's own (7772). */
export type WiredUiSaveResultMessageType = {
    furniId: number;
    /** 0 saved, else `wired.ui.error.<n>`. */
    errorCode: number;
};

export class WiredUiSaveResultMessage implements IIncomingPacket<WiredUiSaveResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredUiSaveResultMessageType {
        return {
            furniId: wrapper.readInt(),
            errorCode: wrapper.readInt(),
        };
    }
}
