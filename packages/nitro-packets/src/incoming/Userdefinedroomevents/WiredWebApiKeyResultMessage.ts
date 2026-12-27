// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type WiredWebApiKeyResultMessageType = {
    /** The variables web API addon the key was generated for. */
    wiredId: number;
    /** True for the read key, false for the write key - the flag `WiredGenerateWebApiKeyComposer` was sent with. */
    isReadKey: boolean;
    key: string;
};

/** The answer to `WiredGenerateWebApiKeyComposer`. */
export class WiredWebApiKeyResultMessage implements IIncomingPacket<WiredWebApiKeyResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredWebApiKeyResultMessageType {
        const wiredId = wrapper.readInt();
        const isReadKey = wrapper.readBoolean();
        const key = wrapper.readString();

        return { wiredId, isReadKey, key };
    }
}
