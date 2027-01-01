// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { AccountAvatarParser } from './Data/AccountAvatarParser';
import { IAccountAvatar } from './Data/IAccountAvatar';

/** What `CreateAvatarResultMessage` sends as the avatar's id when none was made. */
export const CreateAvatarFailure = {
    TooManyAvatars: '-1',
    OutOfSlots: '-2',
    InvalidName: '-3',
    InvalidFigure: '-4',
    IdentityNotVerified: '-5',
} as const;

/**
 * The avatar `CreateAvatarComposer` made, or a `CreateAvatarFailure` as its id. The header is the
 * port's own (7791).
 */
export type CreateAvatarResultMessageType = {
    avatar: IAccountAvatar;
    /** `null` when the server does not say which request it answers; the client ignores such a one. */
    requestId: number | null;
};

export class CreateAvatarResultMessage implements IIncomingPacket<CreateAvatarResultMessageType> {
    public parse(wrapper: IMessageDataWrapper): CreateAvatarResultMessageType {
        return {
            avatar: AccountAvatarParser(wrapper),
            requestId: wrapper.bytesAvailable ? wrapper.readInt() : null,
        };
    }
}
