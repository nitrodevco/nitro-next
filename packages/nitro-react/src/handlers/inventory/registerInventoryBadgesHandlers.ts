/**
 * The inventory's badge list.
 *
 * - `Badges` comes in fragments, which are collected and handed on once all are in. The list does
 *   not say which badges are worn, and it empties the worn list.
 * - `HabboUserBadges` for the user fills the worn list, in the order the message lists them. The
 *   server sends it after the list, and on the other occasions it sends the user's badges; one for
 *   anyone else is left to the infostand and the profile.
 * - `BadgeReceived`: one badge added, or updated and taken off.
 * - An achievement level's badge comes with its notification (`registerAchievementHandlers`).
 * - `BadgePointLimits`: fills a description's `%limit%` (`utils/badgeLocalization`).
 *
 * The list is asked for the first time the model is found empty, and when the badges tab opens
 * (`commands/inventory/inventoryBadgeCommands`).
 */
import { BadgePointLimitsEventMessage, BadgeReceivedEventMessage, BadgesEventMessage, HabboUserBadgesMessage, IInventoryBadge } from '@nitrodevco/nitro-packets';

import { WebSocketConnection } from '#base/context/communication';
import { inventoryStore } from '#base/context/inventory';
import { systemStore } from '#base/context/system';
import { userStore } from '#base/context/user';

import { createFragmentBuffer } from '../fragmentBuffer';
import { on, subscribeAll } from '../packetSubscriptions';

export const registerInventoryBadgesHandlers = ({ subscribe }: WebSocketConnection) => {
    const { initBadges, updateBadge } = inventoryStore.getState();
    const { setBadgePointLimits } = systemStore.getState();
    const fragments = createFragmentBuffer<IInventoryBadge[]>(received => received.flat());

    return subscribeAll(subscribe, [
        on(BadgesEventMessage, (data) => {
            const badges = fragments.add(data.badges, data.totalFragments, data.fragmentNo);

            if (!badges) return;

            initBadges(badges);
        }),

        on(HabboUserBadgesMessage, (data) => {
            if (data.userId !== userStore.getState().userId) return;

            // The message carries no numeric id, so a badge it names keeps the one it has.
            for (const badge of data.selectedBadges) updateBadge({ badgeId: 0, badgeCode: badge.badgeCode, ownerCount: badge.ownerCount, badgeRarityId: badge.badgeRarityId }, true);
        }),

        on(BadgeReceivedEventMessage, data => updateBadge(data, false)),

        on(BadgePointLimitsEventMessage, data => setBadgePointLimits(Object.fromEntries(data.data.map(entry => [ entry.badgeId, entry.limit ])))),
    ]);
};
