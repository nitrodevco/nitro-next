// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetCraftingRecipeComposerType = {
    /** Which recipe to list the ingredients of. */
    recipeCode: string;
};

export class GetCraftingRecipeComposer implements IOutgoingPacket<GetCraftingRecipeComposerType> {
    public constructor(private params: GetCraftingRecipeComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.recipeCode,
        ];
    }
}
