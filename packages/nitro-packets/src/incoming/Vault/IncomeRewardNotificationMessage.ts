// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/** The category of the reward that just came in (a byte). */
export type IncomeRewardNotificationMessageType = {
    rewardCategory: number;
};

export class IncomeRewardNotificationMessage implements IIncomingPacket<IncomeRewardNotificationMessageType> {
    public parse(wrapper: IMessageDataWrapper): IncomeRewardNotificationMessageType {
        const rewardCategory = wrapper.readByte();

        return { rewardCategory };
    }
}
