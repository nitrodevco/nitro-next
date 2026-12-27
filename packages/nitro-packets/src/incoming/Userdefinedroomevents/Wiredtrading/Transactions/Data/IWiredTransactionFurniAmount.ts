// Body filled by hand: the packet sync must not replace it.
import { IChestItemType } from '@nitrodevco/nitro-api';

/** One entry of an item type to amount map, kept as a list so the key stays a plain object. */
export interface IWiredTransactionFurniAmount {
    itemType: IChestItemType;
    amount: number;
}
