// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredTradeConfirmComposerType = {
    /** False for the first step (accept the offer), true for the second (confirm after the countdown). */
    isFinalConfirm: boolean;
};

export class WiredTradeConfirmComposer implements IOutgoingPacket<WiredTradeConfirmComposerType> {
    public constructor(private params: WiredTradeConfirmComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.isFinalConfirm,
        ];
    }
}
