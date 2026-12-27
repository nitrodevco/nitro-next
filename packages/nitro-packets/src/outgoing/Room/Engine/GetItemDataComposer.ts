// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetItemDataComposerType = {
    objectId: number;
};

export class GetItemDataComposer implements IOutgoingPacket<GetItemDataComposerType> {
    public constructor(private params: GetItemDataComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
        ];
    }
}
