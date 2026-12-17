// Body filled by hand from the packet generator output - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type AchievementResolutionProgressMessageType = {
    /** The resolution furni the progress is of. */
    stuffId: number;
    achievementId: number;
    /** The badge of the level to reach. */
    requiredLevelBadgeCode: string;
    userProgress: number;
    totalProgress: number;
    /** The seconds left to reach it. */
    endTime: number;
};

export class AchievementResolutionProgressMessage implements IIncomingPacket<AchievementResolutionProgressMessageType> {
    public parse(wrapper: IMessageDataWrapper): AchievementResolutionProgressMessageType {
        const packet: AchievementResolutionProgressMessageType = {
            stuffId: wrapper.readInt(),
            achievementId: wrapper.readInt(),
            requiredLevelBadgeCode: wrapper.readString(),
            userProgress: wrapper.readInt(),
            totalProgress: wrapper.readInt(),
            endTime: wrapper.readInt(),
        };

        return packet;
    }
}
