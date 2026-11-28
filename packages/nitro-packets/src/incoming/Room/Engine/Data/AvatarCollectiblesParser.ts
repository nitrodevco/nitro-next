// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { IAvatarCollectible, IAvatarCollectibles, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Build 116's `Ere`, the collectibles a user wears: the NFT avatar's id, then a count of
 * (figure set id, serial number, series size). `UsersMessageParser` reads it for a real user and
 * `UserChangeMessageParser` for whoever changed - the block the latter read and threw away before.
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
