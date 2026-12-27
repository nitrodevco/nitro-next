// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type TogglePetRidingPermissionComposerType = {
    petId: number;
};

/** Lets anyone, or only you, ride this horse. */
export class TogglePetRidingPermissionComposer implements IOutgoingPacket<TogglePetRidingPermissionComposerType> {
    public constructor(private params: TogglePetRidingPermissionComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.petId,
        ];
    }
}
