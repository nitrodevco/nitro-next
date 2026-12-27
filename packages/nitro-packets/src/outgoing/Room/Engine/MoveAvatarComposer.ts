// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type MoveAvatarComposerType = {
    targetX: number;
    targetY: number;
};

export class MoveAvatarComposer implements IOutgoingPacket<MoveAvatarComposerType> {
    public constructor(private params: MoveAvatarComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.targetX,
            this.params.targetY,
        ];
    }
}
