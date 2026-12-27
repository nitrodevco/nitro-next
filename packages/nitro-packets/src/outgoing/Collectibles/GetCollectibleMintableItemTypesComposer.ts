// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Which furni types may be minted. */
export type GetCollectibleMintableItemTypesComposerType = object;

export class GetCollectibleMintableItemTypesComposer implements IOutgoingPacket<GetCollectibleMintableItemTypesComposerType> {
    public constructor(private params: GetCollectibleMintableItemTypesComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [];
    }
}
