// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The options on the chest window itself; each mirrors a key of the chest furni's data map. */
export type SetChestOptionsComposerType = {
    chestId: number;
    /** `locked` */
    isLocked: boolean;
    /** `auto_lock` */
    autoLock: boolean;
    /** `capacity`: how many items the chest takes. */
    capacity: number;
};

export class SetChestOptionsComposer implements IOutgoingPacket<SetChestOptionsComposerType> {
    public constructor(private params: SetChestOptionsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.chestId,
            this.params.isLocked,
            this.params.autoLock,
            this.params.capacity,
        ];
    }
}
