// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type TriggerHabbiconComposerType = {
    habbiconId: number;
};

/** The habbicon the user picked in the chat bar, shown over them in the room. */
export class TriggerHabbiconComposer implements IOutgoingPacket<TriggerHabbiconComposerType> {
    public constructor(private params: TriggerHabbiconComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.habbiconId,
        ];
    }
}
