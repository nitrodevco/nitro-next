// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type TogglePetBreedingPermissionComposerType = {
    petId: number;
};

/** Lets anyone, or only you, breed with this pet. */
export class TogglePetBreedingPermissionComposer implements IOutgoingPacket<TogglePetBreedingPermissionComposerType> {
    public constructor(private params: TogglePetBreedingPermissionComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.petId,
        ];
    }
}
