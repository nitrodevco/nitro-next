// Body filled by hand from build 116's composer - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Build 116's `UnknownClass_36fb39`: asks what retiring a pet costs (`PetsModel.requestInitialization`). */
export type GetPetRetirementPriceComposerType = object;

export class GetPetRetirementPriceComposer implements IOutgoingPacket<GetPetRetirementPriceComposerType> {
    public constructor(private params: GetPetRetirementPriceComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
        ];
    }
}
