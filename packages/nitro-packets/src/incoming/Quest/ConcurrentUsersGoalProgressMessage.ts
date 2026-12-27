// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export type ConcurrentUsersGoalProgressMessageType = {
    /** 0 disabled, 1 active, 2 redeem, 3 rewarded. */
    state: number;
    userCount: number;
    userCountGoal: number;
};

export class ConcurrentUsersGoalProgressMessage implements IIncomingPacket<ConcurrentUsersGoalProgressMessageType> {
    public parse(wrapper: IMessageDataWrapper): ConcurrentUsersGoalProgressMessageType {
        const state = wrapper.readInt();
        const userCount = wrapper.readInt();
        const userCountGoal = wrapper.readInt();

        return { state, userCount, userCountGoal };
    }
}
