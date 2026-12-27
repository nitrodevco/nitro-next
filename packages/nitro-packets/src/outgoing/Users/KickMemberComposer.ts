// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type KickMemberComposerType = {
    guildId: number;
    userId: number;
    /** Kicking the member and barring them from asking again - `handleUserBlock` rather than `handleUserKick`. */
    blocked: boolean;
};

export class KickMemberComposer implements IOutgoingPacket<KickMemberComposerType> {
    public constructor(private params: KickMemberComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.guildId,
            this.params.userId,
            this.params.blocked,
        ];
    }
}
