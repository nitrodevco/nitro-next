// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type SetAdjacentCustomStackingHeightComposerType = {
    objectId: number;
    /** The helper's move-down button; false for move-up. The server picks the next stacking height that way. */
    down: boolean;
};

export class SetAdjacentCustomStackingHeightComposer implements IOutgoingPacket<SetAdjacentCustomStackingHeightComposerType> {
    public constructor(private params: SetAdjacentCustomStackingHeightComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
            this.params.down,
        ];
    }
}
