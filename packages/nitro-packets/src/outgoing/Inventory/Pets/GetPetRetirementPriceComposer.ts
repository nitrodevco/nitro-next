import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetPetRetirementPriceComposerType = object;

export class GetPetRetirementPriceComposer implements IOutgoingPacket<GetPetRetirementPriceComposerType> {
    public constructor(private params: GetPetRetirementPriceComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
        ];
    }
}
