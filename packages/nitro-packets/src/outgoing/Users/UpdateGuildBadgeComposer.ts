import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type UpdateGuildBadgeComposerType = {
    groupId: number;
    /** `partId, colorId, position` per layer. */
    badgeSettings: number[];
};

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
