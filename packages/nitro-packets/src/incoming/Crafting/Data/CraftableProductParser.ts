import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { ICraftableProduct } from './ICraftableProduct';

export const CraftableProductParser = (wrapper: IMessageDataWrapper): ICraftableProduct => ({
    recipeCode: wrapper.readString(),
    productCode: wrapper.readString(),
    furnitureClassName: wrapper.readString(),
});
