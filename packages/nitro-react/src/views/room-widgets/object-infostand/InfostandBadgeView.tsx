/**
 * One badge slot of the infostand, and the badge details shown left of it while the pointer is over
 * it (`badge_details`). A group badge's details name the group only. A user badge of a standalone
 * rarity tier glows when it is shown and each time its details are.
 */
import { Container as PixiContainer, FederatedPointerEvent } from 'pixi.js';
import { useState } from 'react';

import { useBadgeImageUrl, useGroupBadgeImageUrl } from '#base/context/system';
import { BoxLayout, getGlobalRect, GlobalRect, Region } from '#base/theme';
import { BadgeDetailsPopup } from '#base/views/shared/BadgeDetailsPopup';
import { BadgeGlowImage } from '#base/views/shared/BadgeGlowImage';
import { useBadgeDetails } from '#base/views/shared/useBadgeDetails';

export interface InfostandBadgeViewProps {
    /** A badge code, or for a group badge the badge data string. */
    code: string | undefined;
    group?: boolean;
    /** How many own the badge (shown for 1-999) and its rarity tier, which tags the details. */
    ownerCount?: number;
    rarityId?: number;
    /** -1 or none for a badge that never glows. */
    glowColor?: number;
    /** Each new value plays the glow. */
    glowSignal?: number;
    /** A group badge shows no details without it. */
    groupName?: string;
    onPress?: () => void;
    layout?: BoxLayout;
}

export const InfostandBadgeView = ({ code, group = false, ownerCount, rarityId, glowColor = -1, glowSignal, groupName, onPress, layout }: InfostandBadgeViewProps) => {
    const badgeUrl = useBadgeImageUrl();
    const groupBadgeUrl = useGroupBadgeImageUrl();
    const badgeDetails = useBadgeDetails();
    const [ anchor, setAnchor ] = useState<GlobalRect | null>(null);
    const [ hovers, setHovers ] = useState(0);

    const url = !code?.length
        ? undefined
        : (group ? groupBadgeUrl(code) : badgeUrl(code));

    const hasDetails = group ? !!groupName : !!code?.length;

    const showDetails = (event: FederatedPointerEvent) => {
        if (!hasDetails) return;

        if (!group) setHovers(count => count + 1);
        if (event.currentTarget instanceof PixiContainer) setAnchor(getGlobalRect(event.currentTarget));
    };

    const details = (!anchor || !hasDetails)
        ? null
        : group ? { name: groupName ?? '', description: '' } : badgeDetails(code ?? '', ownerCount, rarityId);

    return (
        <Region
            cursor={onPress ? 'pointer' : undefined}
            onPointerTap={onPress}
            onPointerOver={showDetails}
            onPointerOut={() => setAnchor(null)}
            layout={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center', ...layout }}
        >
            <BadgeGlowImage
                url={url}
                glowColor={group ? -1 : glowColor}
                glowSignal={((glowSignal === undefined) && !hovers) ? undefined : `${glowSignal ?? ''}:${hovers}`}
            />
            {(anchor && details) && (
                <BadgeDetailsPopup
                    templateId="habbo-room-ui-com/badge_details"
                    anchor={anchor}
                    side="left"
                    details={details}
                />
            )}
        </Region>
    );
};
