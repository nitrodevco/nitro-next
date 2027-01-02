import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { ICraftingIngredient } from './ICraftingIngredient';

export const CraftingIngredientParser = (wrapper: IMessageDataWrapper): ICraftingIngredient => ({
    count: wrapper.readInt(),
    furnitureClassName: wrapper.readString(),
});
