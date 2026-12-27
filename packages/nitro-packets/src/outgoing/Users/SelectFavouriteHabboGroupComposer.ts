// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type SelectFavouriteHabboGroupComposerType = {
    groupId: number;
};

/** Wears the group's badge. */
export class SelectFavouriteHabboGroupComposer implements IOutgoingPacket<SelectFavouriteHabboGroupComposerType> {
    public constructor(private params: SelectFavouriteHabboGroupComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
        ];
    }
}
