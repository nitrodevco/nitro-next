// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Open the NFT reward box standing in the room with this id (header 3624), once the user confirms.
 * The result comes back as `RedeemNftLootBoxStateMessage` / `RedeemNftLootBoxResultMessage`.
 */
export type RedeemNftLootBoxComposerType = {
    objectId: number;
};

export class RedeemNftLootBoxComposer implements IOutgoingPacket<RedeemNftLootBoxComposerType> {
    public constructor(private params: RedeemNftLootBoxComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
        ];
    }
}
