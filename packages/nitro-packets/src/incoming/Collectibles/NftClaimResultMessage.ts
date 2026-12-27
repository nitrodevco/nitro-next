// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * The answer to claiming every reward claim; `resultCode` 0 is success, anything else is shown in
 * `collectibles.claiming.failed` (`%id%`).
 */
export type NftClaimResultMessageType = {
    resultCode: number;
};

export class NftClaimResultMessage implements IIncomingPacket<NftClaimResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): NftClaimResultMessageType {
        return { resultCode: wrapper.readShort() };
    }
}
