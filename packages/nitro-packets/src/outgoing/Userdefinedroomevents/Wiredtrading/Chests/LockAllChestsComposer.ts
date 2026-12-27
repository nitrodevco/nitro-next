// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type LockAllChestsComposerType = {
    /** True locks the room's chests, false unlocks them. */
    lock: boolean;
    /**
     * Only the "lock all" button sends true, as `(true, true)` after a confirm; the plain lock and
     * unlock buttons send false.
     */
    all: boolean;
};

export class LockAllChestsComposer implements IOutgoingPacket<LockAllChestsComposerType> {
    public constructor(private params: LockAllChestsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.lock,
            this.params.all,
        ];
    }
}
