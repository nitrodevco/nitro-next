// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type CompostPlantComposerType = {
    petId: number;
};

/** Composts a dead monsterplant. */
export class CompostPlantComposer implements IOutgoingPacket<CompostPlantComposerType> {
    public constructor(private params: CompostPlantComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.petId,
        ];
    }
}
