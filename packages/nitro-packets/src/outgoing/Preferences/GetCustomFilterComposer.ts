import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetCustomFilterComposerType = object;

export class GetCustomFilterComposer implements IOutgoingPacket<GetCustomFilterComposerType> {
    public constructor(private params: GetCustomFilterComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
        ];
    }
}
