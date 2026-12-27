// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ShoutComposerType = {
    text: string;
    styleId: number;
};

export class ShoutComposer implements IOutgoingPacket<ShoutComposerType> {
    public constructor(private params: ShoutComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.text,
            this.params.styleId,
        ];
    }
}
