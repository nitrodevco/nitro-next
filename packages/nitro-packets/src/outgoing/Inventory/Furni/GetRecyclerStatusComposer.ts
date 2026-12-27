// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetRecyclerStatusComposerType = object;

export class GetRecyclerStatusComposer implements IOutgoingPacket<GetRecyclerStatusComposerType> {
    public constructor(private params: GetRecyclerStatusComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [];
    }
}
