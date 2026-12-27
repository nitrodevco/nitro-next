// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type OpenComposerType = {
    id: number;
};

export class OpenComposer implements IOutgoingPacket<OpenComposerType> {
    public constructor(private params: OpenComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.id,
        ];
    }
}
