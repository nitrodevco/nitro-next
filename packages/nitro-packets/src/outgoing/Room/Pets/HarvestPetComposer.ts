import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type HarvestPetComposerType = {
    petId: number;
};

export class HarvestPetComposer implements IOutgoingPacket<HarvestPetComposerType> {
    public constructor(private params: HarvestPetComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.petId,
        ];
    }
}
