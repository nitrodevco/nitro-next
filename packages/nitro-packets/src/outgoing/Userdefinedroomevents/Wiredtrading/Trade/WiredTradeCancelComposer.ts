// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredTradeCancelComposerType = object;

export class WiredTradeCancelComposer implements IOutgoingPacket<WiredTradeCancelComposerType> {
    public constructor(private params: WiredTradeCancelComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
        ];
    }
}
