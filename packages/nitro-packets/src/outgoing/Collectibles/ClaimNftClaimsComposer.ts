// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Claim every reward claim. Both strings go empty: the Flash composer does not say what they are,
 * and no caller fills them.
 */
export type ClaimNftClaimsComposerType = {
    param1?: string;
    param2?: string;
};

export class ClaimNftClaimsComposer implements IOutgoingPacket<ClaimNftClaimsComposerType> {
    public constructor(private params: ClaimNftClaimsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.param1 ?? '',
            this.params.param2 ?? '',
        ];
    }
}
