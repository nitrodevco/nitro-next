// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WiredGetUserPermanentVariablesComposerType = {
    /** `RoomObjectUserType` as a number: 1 user, 2 pet, 4 bot. */
    entityType: number;
    /** `IWiredUserVariablesElement.entityId`. */
    entityId: number;
};

/** Answered by `WiredUserPermanentVariablesMessage`. */
export class WiredGetUserPermanentVariablesComposer implements IOutgoingPacket<WiredGetUserPermanentVariablesComposerType> {
    public constructor(private params: WiredGetUserPermanentVariablesComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.entityType,
            this.params.entityId,
        ];
    }
}
