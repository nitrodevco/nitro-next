// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetPetRetirementPriceComposerType = object;

export class GetPetRetirementPriceComposer implements IOutgoingPacket<GetPetRetirementPriceComposerType> {
    public constructor(private params: GetPetRetirementPriceComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
        ];
    }
}
