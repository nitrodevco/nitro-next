// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type SetOnlineIndicatorPreferenceComposerType = {
    /** `memenu.settings.other.friend.online.notification.<n>`: 0 everyone, 1 users in my relationship status, 2 nobody. */
    selection: number;
};

export class SetOnlineIndicatorPreferenceComposer implements IOutgoingPacket<SetOnlineIndicatorPreferenceComposerType> {
    public constructor(private params: SetOnlineIndicatorPreferenceComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.selection,
        ];
    }
}
