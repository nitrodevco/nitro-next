// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * The user's Collector (stardust) wallet, then the wallets linked to the account. `walletAddresses`
 * has the stardust wallet first when there is one, then the linked ones.
 */
export type CollectibleWalletAddressesMessageType = {
    stardustWalletAddress: string;
    walletAddresses: string[];
};

export class CollectibleWalletAddressesMessage implements IIncomingPacket<CollectibleWalletAddressesMessageType> {
    public parse(wrapper: IMessageDataWrapper): CollectibleWalletAddressesMessageType {
        const stardustWalletAddress = wrapper.readString();
        const walletAddresses: string[] = [];

        if (stardustWalletAddress !== '') walletAddresses.push(stardustWalletAddress);

        const count = wrapper.readInt();

        for (let i = 0; i < count; i++) walletAddresses.push(wrapper.readString());

        return { stardustWalletAddress, walletAddresses };
    }
}
