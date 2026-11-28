// Body filled by hand from build 116's composer - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 116's `UnknownClass_c7c8b9`: the paid name change window giving up one of the user's
 * reserved names (`UnknownClass_865deb.unk_c1806d`), by the id `ReservedNamesMessage` gave it; the
 * server answers with the list again. The header is the port's own (7731), which only a server that
 * has it answers.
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
