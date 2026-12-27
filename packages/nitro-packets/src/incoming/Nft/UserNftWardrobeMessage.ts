// Body filled by hand: the packet sync must not replace it.
// The body: a count, then `NftWardrobeItem`s.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { INftWardrobeItem, NftWardrobeItemParser } from '../Data/NftWardrobeItemParser';

export type UserNftWardrobeMessageType = {
    nftAvatars: INftWardrobeItem[];
};

export class UserNftWardrobeMessage implements IIncomingPacket<UserNftWardrobeMessageType> {
    public parse(wrapper: IMessageDataWrapper): UserNftWardrobeMessageType {
        const nftAvatars: INftWardrobeItem[] = [];
        let count = wrapper.readInt();

        while (count-- > 0) nftAvatars.push(NftWardrobeItemParser(wrapper));

        return { nftAvatars };
    }
}
