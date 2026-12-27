// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type UseWallItemComposerType = {
    objectId: number;
    param: number;
};

export class UseWallItemComposer implements IOutgoingPacket<UseWallItemComposerType> {
    public constructor(private params: UseWallItemComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
            this.params.param,
        ];
    }
}
