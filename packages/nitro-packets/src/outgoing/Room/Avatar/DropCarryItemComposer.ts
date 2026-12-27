// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type DropCarryItemComposerType = object;

export class DropCarryItemComposer implements IOutgoingPacket<DropCarryItemComposerType> {
    public constructor(private params: DropCarryItemComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [

        ];
    }
}
