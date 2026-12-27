import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetBadgeInfoComposerType = {
    badgeCode: string;
};

/** The hotel-wide figures for one badge. */
export class GetBadgeInfoComposer implements IOutgoingPacket<GetBadgeInfoComposerType> {
    public constructor(private params: GetBadgeInfoComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.badgeCode,
        ];
    }
}
