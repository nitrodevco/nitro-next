// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetGuildFurniContextMenuInfoComposerType = {
    objectId: number;
    /** The guild the furni was customised for, off its own model. */
    guildId: number;
};

export class GetGuildFurniContextMenuInfoComposer implements IOutgoingPacket<GetGuildFurniContextMenuInfoComposerType> {
    public constructor(private params: GetGuildFurniContextMenuInfoComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
            this.params.guildId,
        ];
    }
}
