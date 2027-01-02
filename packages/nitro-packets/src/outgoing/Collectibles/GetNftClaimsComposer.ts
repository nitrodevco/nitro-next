import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The reward claims of a wallet. */
export type GetNftClaimsComposerType = {
    walletAddress: string;
};

export class GetNftClaimsComposer implements IOutgoingPacket<GetNftClaimsComposerType> {
    public constructor(private params: GetNftClaimsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.walletAddress,
        ];
    }
}
