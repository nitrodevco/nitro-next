// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type SetMannequinNameComposerType = {
    objectId: number;
    name: string;
};

export class SetMannequinNameComposer implements IOutgoingPacket<SetMannequinNameComposerType> {
    public constructor(private params: SetMannequinNameComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
            this.params.name,
        ];
    }
}
