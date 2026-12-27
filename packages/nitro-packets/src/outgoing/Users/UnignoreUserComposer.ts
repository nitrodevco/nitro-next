// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type UnignoreUserComposerType = {
    userId: number;
};

export class UnignoreUserComposer implements IOutgoingPacket<UnignoreUserComposerType> {
    public constructor(private params: UnignoreUserComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.userId,
        ];
    }
}
