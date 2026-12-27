// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { ICraftingIngredient } from './ICraftingIngredient';

export const CraftingIngredientParser = (wrapper: IMessageDataWrapper): ICraftingIngredient => ({
    count: wrapper.readInt(),
    furnitureClassName: wrapper.readString(),
});
