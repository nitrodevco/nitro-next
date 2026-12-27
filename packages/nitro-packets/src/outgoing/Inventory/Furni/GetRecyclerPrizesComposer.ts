// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetRecyclerPrizesComposerType = object;

export class GetRecyclerPrizesComposer implements IOutgoingPacket<GetRecyclerPrizesComposerType> {
    public constructor(private params: GetRecyclerPrizesComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [];
    }
}
