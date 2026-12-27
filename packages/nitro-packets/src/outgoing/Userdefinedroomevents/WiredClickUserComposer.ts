// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredClickUserComposerType = {
    /** The room index of the user that was clicked - not the user id. */
    userIndex: number;
};

/**
 * Sent only while `WiredEnvironmentMessage.hasClickUserWired` is set; answered by
 * `WiredClickUserResponseMessage`.
 */
export class WiredClickUserComposer implements IOutgoingPacket<WiredClickUserComposerType> {
    public constructor(private params: WiredClickUserComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.userIndex,
        ];
    }
}
