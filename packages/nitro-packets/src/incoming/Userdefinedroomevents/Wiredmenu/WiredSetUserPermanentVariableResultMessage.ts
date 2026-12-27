// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type WiredSetUserPermanentVariableResultMessageType = {
    success: boolean;
};

/** The answer to `WiredSetUserPermanentVariableComposer`. */
export class WiredSetUserPermanentVariableResultMessage implements IIncomingPacket<WiredSetUserPermanentVariableResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredSetUserPermanentVariableResultMessageType {
        const success = wrapper.readBoolean();

        return { success };
    }
}
