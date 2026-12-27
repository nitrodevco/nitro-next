// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type OpenFlatConnectionComposerType = {
    roomId: number;
    password: string;
    unknown1: number;
};

export class OpenFlatConnectionComposer implements IOutgoingPacket<OpenFlatConnectionComposerType> {
    public constructor(private params: OpenFlatConnectionComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.roomId,
            this.params.password,
            this.params.unknown1,
        ];
    }
}
