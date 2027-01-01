// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Asks for a login ticket for another avatar of the user's account, answered by
 * `SwitchAvatarResultMessage`. The header is the port's own (7792).
 */
export type SwitchAvatarComposerType = {
    requestId: number;
    avatarId: string;
};

export class SwitchAvatarComposer implements IOutgoingPacket<SwitchAvatarComposerType> {
    public constructor(private params: SwitchAvatarComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.requestId,
            this.params.avatarId,
        ];
    }
}
