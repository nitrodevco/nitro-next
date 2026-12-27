// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type UpdateThreadComposerType = {
    groupId: number;
    threadId: number;
    isLocked: boolean;
    isSticky: boolean;
};

/** The sticky flag is sent before the lock. */
export class UpdateThreadComposer implements IOutgoingPacket<UpdateThreadComposerType> {
    public constructor(private params: UpdateThreadComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.groupId,
            this.params.threadId,
            this.params.isSticky,
            this.params.isLocked,
        ];
    }
}
