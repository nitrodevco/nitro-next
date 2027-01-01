// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Another avatar for the user's account, answered by `CreateAvatarResultMessage`. The header is the
 * port's own (7791).
 */
export type CreateAvatarComposerType = {
    name: string;
    /** `M` or `F`. */
    gender: string;
    figure: string;
    publicProfile: boolean;
    requestId: number;
};

export class CreateAvatarComposer implements IOutgoingPacket<CreateAvatarComposerType> {
    public constructor(private params: CreateAvatarComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.name,
            this.params.gender,
            this.params.figure,
            // The starter room, which the client never chooses here.
            '',
            this.params.publicProfile,
            this.params.requestId,
        ];
    }
}
