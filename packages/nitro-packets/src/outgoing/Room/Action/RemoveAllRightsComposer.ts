// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RemoveAllRightsComposerType = {
    roomId: number;
};

export class RemoveAllRightsComposer implements IOutgoingPacket<RemoveAllRightsComposerType> {
    public constructor(private params: RemoveAllRightsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.roomId,
        ];
    }
}
