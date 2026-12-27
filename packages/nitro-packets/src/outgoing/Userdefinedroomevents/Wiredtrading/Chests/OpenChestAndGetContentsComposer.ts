// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type OpenChestAndGetContentsComposerType = {
    chestId: number;
};

export class OpenChestAndGetContentsComposer implements IOutgoingPacket<OpenChestAndGetContentsComposerType> {
    public constructor(private params: OpenChestAndGetContentsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.chestId,
        ];
    }
}
