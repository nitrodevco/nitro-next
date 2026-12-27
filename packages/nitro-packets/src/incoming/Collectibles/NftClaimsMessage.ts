// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { INftClaim, NftClaimParser } from '../Data/NftClaimParser';

/** The reward claims of one wallet. */
export type NftClaimsMessageType = {
    nftClaims: INftClaim[];
};

export class NftClaimsMessage implements IIncomingPacket<NftClaimsMessageType> {
    public parse(wrapper: IMessageDataWrapper): NftClaimsMessageType {
        return { nftClaims: ParseArray(wrapper, NftClaimParser) };
    }
}
