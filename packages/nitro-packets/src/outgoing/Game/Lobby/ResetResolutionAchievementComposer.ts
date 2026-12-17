// Body filled by hand from the packet generator output - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ResetResolutionAchievementComposerType = {
    /** The resolution furni to start over. */
    objectId: number;
};

export class ResetResolutionAchievementComposer implements IOutgoingPacket<ResetResolutionAchievementComposerType> {
    public constructor(private params: ResetResolutionAchievementComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
        ];
    }
}
