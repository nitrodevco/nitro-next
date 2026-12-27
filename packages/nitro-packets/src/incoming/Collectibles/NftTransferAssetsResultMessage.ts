// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * The answer to a transfer out of the Collector wallet; `resultCode` 0 is success, anything else is
 * shown in `collectibles.transfer.error` (`%id%`).
 */
export type NftTransferAssetsResultMessageType = {
    resultCode: number;
};

export class NftTransferAssetsResultMessage implements IIncomingPacket<NftTransferAssetsResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): NftTransferAssetsResultMessageType {
        return { resultCode: wrapper.readShort() };
    }
}
