// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type CloseChestComposerType = {
    chestId: number;
};

export class CloseChestComposer implements IOutgoingPacket<CloseChestComposerType> {
    public constructor(private params: CloseChestComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.chestId,
        ];
    }
}
