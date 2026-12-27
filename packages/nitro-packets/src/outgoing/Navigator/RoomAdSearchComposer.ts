// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RoomAdSearchComposerType = {
    adIndex: number;
    tabId: number;
};

export class RoomAdSearchComposer implements IOutgoingPacket<RoomAdSearchComposerType> {
    public constructor(private params: RoomAdSearchComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.adIndex,
            this.params.tabId,
        ];
    }
}
