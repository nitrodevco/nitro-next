// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * The paid name change window giving up one of the user's reserved names, by the id
 * `ReservedNamesMessage` gave it; the server answers with the list again. The header is the port's
 * own (7731), which only a server that has it answers.
 */
export type ReleaseReservedNameComposerType = {
    reservedNameId: number;
};

export class ReleaseReservedNameComposer implements IOutgoingPacket<ReleaseReservedNameComposerType> {
    public constructor(private params: ReleaseReservedNameComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.reservedNameId,
        ];
    }
}
