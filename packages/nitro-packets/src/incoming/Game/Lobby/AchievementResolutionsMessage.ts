// Body filled by hand from the packet generator output - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { AchievementResolutionDataParser } from '../../Notifications/Data/AchievementResolutionDataParser';
import { IAchievementResolutionData } from '../../Notifications/Data/IAchievementResolutionData';

export type AchievementResolutionsMessageType = {
    /** The resolution furni the list is for. */
    stuffId: number;
    achievements: IAchievementResolutionData[];
    /** The seconds left to finish the one picked. */
    endTime: number;
};

export class AchievementResolutionsMessage implements IIncomingPacket<AchievementResolutionsMessageType> {
    public parse(wrapper: IMessageDataWrapper): AchievementResolutionsMessageType {
        const stuffId = wrapper.readInt();
        const achievements: IAchievementResolutionData[] = [];

        let count = wrapper.readInt();

        while (count > 0) {
            achievements.push(AchievementResolutionDataParser(wrapper));

            count--;
        }

        return { stuffId, achievements, endTime: wrapper.readInt() };
    }
}
