import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredOpenContractComposerType = {
    /** `WiredOpenContractMessage.contractId`. */
    contractId: number;
};

/** The reply to `WiredOpenContractMessage`; answered by `WiredContractContentsMessage`. */
export class WiredOpenContractComposer implements IOutgoingPacket<WiredOpenContractComposerType> {
    public constructor(private params: WiredOpenContractComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.contractId,
        ];
    }
}
