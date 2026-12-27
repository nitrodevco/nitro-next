// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RoomUsersClassificationComposerType = {
    /** The classification the chat command names (`:uc <type>`, `:anew` sends `new`). */
    classification: string;
};

export class RoomUsersClassificationComposer implements IOutgoingPacket<RoomUsersClassificationComposerType> {
    public constructor(private params: RoomUsersClassificationComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.classification,
        ];
    }
}
