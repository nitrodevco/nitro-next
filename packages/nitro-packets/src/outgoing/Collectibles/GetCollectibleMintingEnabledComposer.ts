import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Whether minting is open. */
export type GetCollectibleMintingEnabledComposerType = object;

export class GetCollectibleMintingEnabledComposer implements IOutgoingPacket<GetCollectibleMintingEnabledComposerType> {
    public constructor(private params: GetCollectibleMintingEnabledComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [];
    }
}
