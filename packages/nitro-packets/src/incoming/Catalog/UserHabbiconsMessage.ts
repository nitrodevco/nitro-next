// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseArray, ParseInts } from '@nitrodevco/nitro-api';

/** A habbicon the user holds. */
export interface IUserHabbicon {
    habbiconId: number;
    /** A `HabbiconState`: 1 claimable, 2 owned, 3 favourite. */
    habbiconState: number;
}

export type UserHabbiconsMessageType = {
    habbicons: IUserHabbicon[];
    recentHabbiconIds: number[];
};

export class UserHabbiconsMessage implements IIncomingPacket<UserHabbiconsMessageType> {
    public parse(wrapper: IMessageDataWrapper): UserHabbiconsMessageType {
        const habbicons = ParseArray(wrapper, (wrapper): IUserHabbicon => {
            const habbiconId = wrapper.readInt();
            const habbiconState = wrapper.readInt();

            return { habbiconId, habbiconState };
        });
        const recentHabbiconIds = ParseInts(wrapper);

        return { habbicons, recentHabbiconIds };
    }
}
