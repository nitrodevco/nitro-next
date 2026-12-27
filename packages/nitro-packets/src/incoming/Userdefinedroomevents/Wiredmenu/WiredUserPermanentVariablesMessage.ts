// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IWiredUserPermanentVariablesList } from './Data/IWiredUserPermanentVariablesList';
import { WiredUserPermanentVariablesListParser } from './Data/WiredUserPermanentVariablesListParser';

export type WiredUserPermanentVariablesMessageType = {
    list: IWiredUserPermanentVariablesList;
};

/** The answer to `WiredGetUserPermanentVariablesComposer`. */
export class WiredUserPermanentVariablesMessage implements IIncomingPacket<WiredUserPermanentVariablesMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredUserPermanentVariablesMessageType {
        const list = WiredUserPermanentVariablesListParser(wrapper);

        return { list };
    }
}
