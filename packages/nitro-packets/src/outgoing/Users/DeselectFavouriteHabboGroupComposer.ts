// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type DeselectFavouriteHabboGroupComposerType = {
    groupId: number;
};

/** Takes the group's badge off. */
export class DeselectFavouriteHabboGroupComposer implements IOutgoingPacket<DeselectFavouriteHabboGroupComposerType> {
    public constructor(private params: DeselectFavouriteHabboGroupComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
        ];
    }
}
