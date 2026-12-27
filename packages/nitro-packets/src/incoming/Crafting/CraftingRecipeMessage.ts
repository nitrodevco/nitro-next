// Body filled by hand: the packet sync must not replace it.
import { IIncomingPacket, IMessageDataWrapper, ParseArray } from '@nitrodevco/nitro-api';

import { CraftingIngredientParser } from './Data/CraftingIngredientParser';
import { ICraftingIngredient } from './Data/ICraftingIngredient';

export type CraftingRecipeMessageType = {
    ingredients: ICraftingIngredient[];
};

export class CraftingRecipeMessage implements IIncomingPacket<CraftingRecipeMessageType> {
    public parse(wrapper: IMessageDataWrapper): CraftingRecipeMessageType {
        const packet: CraftingRecipeMessageType = {
            ingredients: ParseArray(wrapper, CraftingIngredientParser),
        };

        return packet;
    }
}
