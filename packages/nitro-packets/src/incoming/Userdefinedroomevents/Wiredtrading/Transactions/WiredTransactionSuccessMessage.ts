// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { IWiredTransactionSuccessContents } from './Data/IWiredTransactionSuccessContents';
import { WiredTransactionSuccessContentsParser } from './Data/WiredTransactionSuccessContentsParser';

export type WiredTransactionSuccessMessageType = {
    contents: IWiredTransactionSuccessContents;
};

/** A wired transaction (payment, trade or reward) went through. */
export class WiredTransactionSuccessMessage implements IIncomingPacket<WiredTransactionSuccessMessageType> {
    public parse(wrapper: IMessageDataWrapper): WiredTransactionSuccessMessageType {
        const contents = WiredTransactionSuccessContentsParser(wrapper);

        return { contents };
    }
}
