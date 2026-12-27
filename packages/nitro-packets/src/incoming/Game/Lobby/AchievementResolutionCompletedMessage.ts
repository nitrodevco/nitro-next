// Body filled by hand: the packet sync must not replace it.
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
