// Body filled by hand from build 116's composer - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Build 116's `UnknownClass_779fd7`: the pet infostand's rename dialog saving a name (`UnknownClass_1e4f20.submit`). */
export type RenamePetComposerType = {
    petId: number;
    name: string;
};

export class RenamePetComposer implements IOutgoingPacket<RenamePetComposerType> {
    public constructor(private params: RenamePetComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.petId,
            this.params.name,
        ];
    }
}
