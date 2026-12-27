// Body filled by hand: the packet sync must not replace it.
import { IAvatarCollectible, IAvatarCollectibles, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * The collectibles a user wears: the NFT avatar's id, then a count of (figure set id, serial number,
 * series size). `UsersMessageParser` reads it for a real user and `UserChangeMessageParser` for
 * whoever changed.
 */
export const AvatarCollectiblesParser = (wrapper: IMessageDataWrapper): IAvatarCollectibles => {
    const nftAvatarId = wrapper.readString();
    const items: IAvatarCollectible[] = [];

    let count = wrapper.readInt();

    while (count > 0) {
        items.push({
            figureSetId: wrapper.readInt(),
            serialNumber: wrapper.readInt(),
            seriesSize: wrapper.readInt(),
        });

        count--;
    }

    return { nftAvatarId, items };
};
