// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type CraftComposerType = {
    objectId: number;
    /** The recipe to make, named as the craftable products listed it. */
    recipeCode: string;
};

export class CraftComposer implements IOutgoingPacket<CraftComposerType> {
    public constructor(private params: CraftComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
            this.params.recipeCode,
        ];
    }
}
