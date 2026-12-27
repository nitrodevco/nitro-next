// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type UpdateGuildBadgeComposerType = {
    groupId: number;
    /** `partId, colorId, position` per layer. */
    badgeSettings: number[];
};

/**
 * The packet tool reads this composer as a `(groupId, userId)` pair; Flash writes a length-prefixed
 * int array, which is what is sent here.
 */
export class UpdateGuildBadgeComposer implements IOutgoingPacket<UpdateGuildBadgeComposerType> {
    public constructor(private params: UpdateGuildBadgeComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.badgeSettings.length,
            ...this.params.badgeSettings.map(value => Math.trunc(value)),
        ];
    }
}
