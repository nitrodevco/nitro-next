// Body filled by hand: the packet sync must not replace it.
import { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { ICraftableProduct } from './ICraftableProduct';

export const CraftableProductParser = (wrapper: IMessageDataWrapper): ICraftableProduct => ({
    recipeCode: wrapper.readString(),
    productCode: wrapper.readString(),
    furnitureClassName: wrapper.readString(),
});
