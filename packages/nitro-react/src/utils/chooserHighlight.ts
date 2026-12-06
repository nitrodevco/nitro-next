/**
 * Build 135's chooser highlight rules, pure: what `RoomDesktop.unk_6d2c5e` makes of a chooser's report
 * of the row under the pointer, and which sprites `RoomEngine.unk_5f0bea` has the canvas tint.
 * `roomChooserCommands`' `hoverChooserRow` applies them.
 */
import { RoomObjectCategoryEnum, RoomObjectUserType, RoomObjectUserTypeUtils } from '@nitrodevco/nitro-api';

import type { ChooserHighlight, ChooserHighlightOwner } from '#base/context/room';

/** What a chooser's report does to the highlight: nothing, or the highlight it becomes (`undefined` for none). */
export type ChooserHighlightChange = { changed: false } | { changed: true; highlight: ChooserHighlight | undefined };

/**
 * `RoomDesktop.unk_6d2c5e`: `owner` reports `item` under the pointer, or `undefined` once none is.
 * A row takes the highlight whoever held it; letting go clears it only for the chooser that holds
 * it. Not Flash's: the row a chooser already holds changes nothing, so a move over it does not
 * reach the store.
 */
export const nextChooserHighlight = (current: ChooserHighlight | undefined, owner: ChooserHighlightOwner, item: { id: number; category: RoomObjectCategoryEnum } | undefined): ChooserHighlightChange => {
    if (!item) return (current?.owner === owner) ? { changed: true, highlight: undefined } : { changed: false };

    if ((current?.owner === owner) && (current.id === item.id) && (current.category === item.category)) return { changed: false };

    return { changed: true, highlight: { owner, id: item.id, category: item.category } };
};

/**
 * `RoomEngine.unk_5f0bea`: a unit whose visualization is a user's (`RoomObjectUserTypes.getVisualizationType`,
 * so a user or a bot) has its avatar tinted alone; a pet and a furni all of their sprites.
 */
export const chooserHighlightsAvatarOnly = (category: RoomObjectCategoryEnum, objectType: string | undefined): boolean => (category === RoomObjectCategoryEnum.Unit)
    && (objectType !== undefined)
    && (RoomObjectUserTypeUtils.getAvatarRealTypeByName(objectType) === RoomObjectUserType.User);
