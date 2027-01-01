// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Asks for the avatars of the user's account (`AvatarListMessage`). The header is the port's own (7790). */
export type GetAvatarListComposerType = object;

export class GetAvatarListComposer implements IOutgoingPacket<GetAvatarListComposerType> {
    public constructor(private params: GetAvatarListComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
        ];
    }
}
