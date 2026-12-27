/**
 * The badge details window's texts for a user badge: its name and description and, with the slot's
 * `SelectedBadgeData`, its rarity tag and owner count (for 1-999 owners).
 */
import { getBadgeRarityLabelKey, getBadgeRarityWhiteBackgroundTagColor } from '@nitrodevco/nitro-api';

import { useBadgePointLimits, useConfigBoolean, useTranslation } from '#base/context/system';
import { getBadgeDesc, getBadgeName, shouldShowBadgeOwnerCount } from '#base/utils';

/** What the window shows. */
export interface BadgeDetails {
    name: string;
    description: string;
    rarity?: { text: string; color: number };
    ownerCount?: string;
}

export const useBadgeDetails = () => {
    const t = useTranslation();
    const badgePointLimits = useBadgePointLimits();
    const uncommonRarityEnabled = useConfigBoolean('badge_rarity.uncommon');

    return (code: string, ownerCount?: number, rarityId?: number): BadgeDetails => {
        const rarityLabel = (rarityId !== undefined) ? t(getBadgeRarityLabelKey(rarityId, uncommonRarityEnabled)) : undefined;

        return {
            name: getBadgeName(t, code),
            description: getBadgeDesc(t, code, badgePointLimits),
            rarity: (rarityId !== undefined)
                ? { text: t('badge.rarity.badge', '', { rarity: rarityLabel ?? '' }), color: getBadgeRarityWhiteBackgroundTagColor(rarityId, uncommonRarityEnabled) }
                : undefined,
            ownerCount: shouldShowBadgeOwnerCount(ownerCount) ? t('badge.owner_count', '', { count: String(ownerCount) }) : undefined,
        };
    };
};
