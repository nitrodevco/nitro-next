// Body filled by hand from build 116's composer - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Build 116's `UnknownClass_047aec`: sends an inventory pet to retirement (`PetsModel.unk_a8173e`). */
export type RetirePetComposerType = {
    petId: number;
};

export class RetirePetComposer implements IOutgoingPacket<RetirePetComposerType> {
    public constructor(private params: RetirePetComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.petId,
        ];
    }
}
