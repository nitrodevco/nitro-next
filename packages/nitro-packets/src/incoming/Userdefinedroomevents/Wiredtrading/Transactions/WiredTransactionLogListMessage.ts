// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IWiredTransactionLogList } from './Data/IWiredTransactionLogList';
import { WiredTransactionLogListParser } from './Data/WiredTransactionLogListParser';

export type WiredTransactionLogListMessageType = {
    logs: IWiredTransactionLogList;
};

/** The answer to `WiredTransactionGetChestLogsComposer` and `WiredTransactionGetRoomLogsComposer`. */
export class WiredTransactionLogListMessage implements IIncomingPacket<WiredTransactionLogListMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredTransactionLogListMessageType {
        const logs = WiredTransactionLogListParser(wrapper);

        return { logs };
    }
}
