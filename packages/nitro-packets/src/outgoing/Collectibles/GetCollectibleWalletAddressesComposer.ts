import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The user's wallets. */
export type GetCollectibleWalletAddressesComposerType = object;

export class GetCollectibleWalletAddressesComposer implements IOutgoingPacket<GetCollectibleWalletAddressesComposerType> {
    public constructor(private params: GetCollectibleWalletAddressesComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [];
    }
}
