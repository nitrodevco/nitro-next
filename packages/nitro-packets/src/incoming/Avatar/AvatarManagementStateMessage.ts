// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

/**
 * Whether the user may open the avatar switcher, sent to a client that named
 * `avatar_management_state`. The header is the port's own (7793).
 */
export type AvatarManagementStateMessageType = {
    avatarId: string;
    available: boolean;
};

export class AvatarManagementStateMessage implements IIncomingPacket<AvatarManagementStateMessageType> {
    public parse(wrapper: IMessageDataWrapper): AvatarManagementStateMessageType {
        return {
            avatarId: wrapper.readString(),
            available: wrapper.readBoolean(),
        };
    }
}
