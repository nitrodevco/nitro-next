// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type MoveWallItemComposerType = {
    objectId: number;
    wallPosition: string;
};

export class MoveWallItemComposer implements IOutgoingPacket<MoveWallItemComposerType> {
    public constructor(private params: MoveWallItemComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
            this.params.wallPosition,
        ];
    }
}
