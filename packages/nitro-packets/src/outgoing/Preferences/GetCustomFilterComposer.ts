// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetCustomFilterComposerType = object;

export class GetCustomFilterComposer implements IOutgoingPacket<GetCustomFilterComposerType> {
    public constructor(private params: GetCustomFilterComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
        ];
    }
}
