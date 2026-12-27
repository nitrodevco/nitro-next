// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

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
