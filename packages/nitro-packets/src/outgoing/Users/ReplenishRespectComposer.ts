// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ReplenishRespectComposerType = object;

export class ReplenishRespectComposer implements IOutgoingPacket<ReplenishRespectComposerType> {
    public constructor(private params: ReplenishRespectComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [

        ];
    }
}
