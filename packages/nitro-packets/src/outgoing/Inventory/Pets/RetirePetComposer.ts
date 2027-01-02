import { IOutgoingPacket } from '@nitrodevco/nitro-api';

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
