// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetResolutionAchievementsComposerType = {
    /** The resolution trophy being opened. */
    objectId: number;
    /** Which achievement to preselect, or 0 for whatever the furni is already set to. */
    selectedAchievementId: number;
};

export class GetResolutionAchievementsComposer implements IOutgoingPacket<GetResolutionAchievementsComposerType> {
    public constructor(private params: GetResolutionAchievementsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
            this.params.selectedAchievementId,
        ];
    }
}
