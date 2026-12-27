/** A carried item id at or above this is no hand item: it has no name and cannot be handed on or dropped. */
const MAX_CARRY_ITEM = 999999;

/** Whether `carryItem` is a real hand item, one that can be named, passed or dropped. */
export const isHandItem = (carryItem: number): boolean => (carryItem > 0) && (carryItem < MAX_CARRY_ITEM);
