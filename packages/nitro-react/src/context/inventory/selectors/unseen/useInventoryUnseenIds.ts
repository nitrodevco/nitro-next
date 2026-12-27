/**
 * The unseen ids of a category, for the pet, bot and badge grids that mark their thumbs as unseen.
 * An empty list when none are.
 */
import { useInventoryStore } from '../../useInventoryStore';

const NONE: readonly number[] = [];

export const useInventoryUnseenIds = (category: number) => useInventoryStore(x => x.unseenItems[category] ?? NONE);
