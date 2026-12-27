// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { ITradingItemList } from '../../Data/ITradingItemList';
import { TradingItemListParser } from '../../Data/TradingItemListParser';

export type TradingItemListEventMessageType = ITradingItemList;

/** Filled in because `WiredTradeItemsUpdateMessage` starts with the same block. */
export class TradingItemListEventMessage implements IIncomingPacket<TradingItemListEventMessageType> {
    public parse(wrapper: IMessageDataWrapper): TradingItemListEventMessageType {
        return TradingItemListParser(wrapper);
    }
}
