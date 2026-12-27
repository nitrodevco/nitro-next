// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The silver fee of a transfer out of the Collector wallet. */
export type GetNftTransferFeeComposerType = object;

export class GetNftTransferFeeComposer implements IOutgoingPacket<GetNftTransferFeeComposerType> {
    public constructor(private params: GetNftTransferFeeComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [];
    }
}
