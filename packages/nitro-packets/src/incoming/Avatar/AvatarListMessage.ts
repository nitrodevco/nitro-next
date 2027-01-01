// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { AccountAvatarParser } from './Data/AccountAvatarParser';
import { IAccountAvatar } from './Data/IAccountAvatar';

/**
 * The avatars of the user's account, the one in use included; the answer to
 * `GetAvatarListComposer`. The header is the port's own (7790).
 */
export type AvatarListMessageType = {
    avatars: IAccountAvatar[];
    /** How many more avatars the account may create now. */
    creatableSlots: number;
    /** Slots past those, drawn empty; sent to a client that named `avatar_roster_capacity`. */
    emptySlots: number;
};

export class AvatarListMessage implements IIncomingPacket<AvatarListMessageType> {
    public parse(wrapper: IMessageDataWrapper): AvatarListMessageType {
        const packet: AvatarListMessageType = {
            avatars: [],
            creatableSlots: 0,
            emptySlots: 0,
        };

        let count = wrapper.readInt();
        while (count > 0) {
            packet.avatars.push(AccountAvatarParser(wrapper));
            count--;
        }

        packet.creatableSlots = wrapper.readInt();
        wrapper.readInt();
        if (wrapper.bytesAvailable) packet.emptySlots = wrapper.readInt();

        return packet;
    }
}
