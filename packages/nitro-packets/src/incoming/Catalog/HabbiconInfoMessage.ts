import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IHabbiconShopItem, parseHabbiconShopItem } from './Data/HabbiconShopItemParser';

export type HabbiconInfoMessageType = {
    habbicon: IHabbiconShopItem;
};

/** One shop habbicon, the answer to `GetHabbiconInfo`. */
export class HabbiconInfoMessage implements IIncomingPacket<HabbiconInfoMessageType> {
    public parse(wrapper: IMessageDataWrapper): HabbiconInfoMessageType {
        return { habbicon: parseHabbiconShopItem(wrapper) };
    }
}
