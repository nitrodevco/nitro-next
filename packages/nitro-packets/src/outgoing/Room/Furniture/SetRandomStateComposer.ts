// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type SetRandomStateComposerType = {
    objectId: number;
    param: number;
};

export class SetRandomStateComposer implements IOutgoingPacket<SetRandomStateComposerType> {
    public constructor(private params: SetRandomStateComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
            this.params.param,
        ];
    }
}
