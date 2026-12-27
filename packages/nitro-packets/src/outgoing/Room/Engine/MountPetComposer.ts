// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type MountPetComposerType = {
    petId: number;
    mount: boolean;
};

/** Climb onto a horse, or off it. */
export class MountPetComposer implements IOutgoingPacket<MountPetComposerType> {
    public constructor(private params: MountPetComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.petId,
            this.params.mount,
        ];
    }
}
