// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ModeratorActionComposerType = {
    /** 0 caution, 1 caution and kick, 3 message, 4 message and kick. */
    actionType: number;
    message: string;
    extra: string;
};

export class ModeratorActionComposer implements IOutgoingPacket<ModeratorActionComposerType> {
    public constructor(private params: ModeratorActionComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [ this.params.actionType, this.params.message, this.params.extra ];
    }
}
