// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IWiredUserVariablesPage } from './Data/IWiredUserVariablesPage';
import { WiredUserVariablesPageParser } from './Data/WiredUserVariablesPageParser';

export type WiredUserVariablesListMessageType = {
    page: IWiredUserVariablesPage;
};

/** The answer to `WiredGetVariableOwnersPageComposer`. */
export class WiredUserVariablesListMessage implements IIncomingPacket<WiredUserVariablesListMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredUserVariablesListMessageType {
        const page = WiredUserVariablesPageParser(wrapper);

        return { page };
    }
}
