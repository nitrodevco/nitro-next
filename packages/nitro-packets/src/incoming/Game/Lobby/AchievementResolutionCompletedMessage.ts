// Body filled by hand from the packet generator output - the generator has no preserve step, so re-apply after a regeneration.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type AchievementResolutionCompletedMessageType = {
    /** The resolution furni's class name. */
    stuffCode: string;
    /** The badge of the level reached. */
    badgeCode: string;
};

export class AchievementResolutionCompletedMessage implements IIncomingPacket<AchievementResolutionCompletedMessageType> {
    public parse(wrapper: IMessageDataWrapper): AchievementResolutionCompletedMessageType {
        const packet: AchievementResolutionCompletedMessageType = {
            stuffCode: wrapper.readString(),
            badgeCode: wrapper.readString(),
        };

        return packet;
    }
}
