// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type WiredContractUpdateResultMessageType = {
    contractId: number;
    isSuccess: boolean;
    /** On failure, the tail of the text key `wiredcontracts.error.<failCode>`. */
    failCode: string;
};

/** The answer to `WiredUpdateContractComposer`. */
export class WiredContractUpdateResultMessage implements IIncomingPacket<WiredContractUpdateResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredContractUpdateResultMessageType {
        const contractId = wrapper.readInt();
        const isSuccess = wrapper.readBoolean();
        const failCode = wrapper.readString();

        return { contractId, isSuccess, failCode };
    }
}
