import { useGroupBadgeImageUrl } from '#base/context/system';
import { BoxLayout, Region, useTextureFromUrl } from '#base/theme';

/**
 * A group's badge (`badge_image` of type `group`). Every group window uses the same url, so the
 * texture cache draws each badge once.
 */
export interface GroupBadgeImageProps {
    /** The group's badge data string, as the details and member packets carry it. */
    badgeCode: string | undefined;
    /** The widget's zoom; the details window draws the 39x39 badge at twice its size. */
    zoom?: number;
    tooltip?: string;
    onPress?: () => void;
    layout?: BoxLayout;
}

export const GroupBadgeImage = ({ badgeCode, zoom = 1, tooltip, onPress, layout }: GroupBadgeImageProps) => {
    const groupBadgeUrl = useGroupBadgeImageUrl();
    const texture = useTextureFromUrl(badgeCode?.length ? groupBadgeUrl(badgeCode) : undefined);

    return (
        <Region
            tooltip={tooltip}
            cursor={onPress ? 'pointer' : undefined}
            onPointerTap={onPress}
            layout={{ alignItems: 'center', justifyContent: 'center', ...layout }}
        >
            {texture && (
                <pixiSprite
                    texture={texture}
                    layout={{ width: texture.width * zoom, height: texture.height * zoom }}
                />
            )}
        </Region>
    );
};
