// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

export interface IUserClassificationData {
    userId: number;
    userName: string;
    classType: string;
}

export type UserClassificationMessageType = {
    users: IUserClassificationData[];
};

/**
 * The users classified, in order. Flash's two maps are keyed by user id and keep the first entry for
 * an id, so a repeated id is read and dropped.
 */
export class UserClassificationMessage implements IIncomingPacket<UserClassificationMessageType> {
    public parse(wrapper: IMessageDataWrapper): UserClassificationMessageType {
        const users: IUserClassificationData[] = [];
        const count = wrapper.readInt();

        for (let i = 0; i < count; i++) {
            const userId = wrapper.readInt();
            const userName = wrapper.readString();
            const classType = wrapper.readString();

            if (!users.some(x => x.userId === userId)) users.push({ userId, userName, classType });
        }

        return { users };
    }
}
