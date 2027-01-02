import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type WiredOpenContractMessageType = {
    contractId: number;
};

/**
 * The server asks the client to open a contract. The client answers with `WiredOpenContractComposer`
 * and waits for the `WiredContractContentsMessage` of that id.
 */
export class WiredOpenContractMessage implements IIncomingPacket<WiredOpenContractMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredOpenContractMessageType {
        const contractId = wrapper.readInt();

        return { contractId };
    }
}
