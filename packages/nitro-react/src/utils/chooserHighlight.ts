/**
 * The chooser highlight rules, pure: what a chooser's report of the row under the pointer does, and
 * which sprites the canvas tints. Applied by `hoverChooserRow`.
 */
import { RoomObjectCategoryEnum, RoomObjectUserType, RoomObjectUserTypeUtils } from '@nitrodevco/nitro-api';

import type { ChooserHighlight, ChooserHighlightOwner } from '#base/context/room';

/** `changed` with an `undefined` highlight clears it. */
export type ChooserHighlightChange = { changed: false } | { changed: true; highlight: ChooserHighlight | undefined };

/**
 * `item` is `undefined` once no row is under `owner`'s pointer. A row takes the highlight from
 * whoever held it; letting go clears it only for the chooser holding it. Not in Flash: hovering the
 * row a chooser already holds changes nothing, so the store is not touched.
 */
export const nextChooserHighlight = (current: ChooserHighlight | undefined, owner: ChooserHighlightOwner, item: { id: number; category: RoomObjectCategoryEnum } | undefined): ChooserHighlightChange => {
    if (!item) return (current?.owner === owner) ? { changed: true, highlight: undefined } : { changed: false };

    if ((current?.owner === owner) && (current.id === item.id) && (current.category === item.category)) return { changed: false };

    return { changed: true, highlight: { owner, id: item.id, category: item.category } };
};

/** A user or bot has its avatar tinted alone; a pet or furni all of its sprites. */
export const chooserHighlightsAvatarOnly = (category: RoomObjectCategoryEnum, objectType: string | undefined): boolean => (category === RoomObjectCategoryEnum.Unit)
    && (objectType !== undefined)
    && (RoomObjectUserTypeUtils.getAvatarRealTypeByName(objectType) === RoomObjectUserType.User);
