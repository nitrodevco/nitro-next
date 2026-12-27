import { IBadgePartData } from '@nitrodevco/nitro-packets';

import { BADGE_IMAGE_HEIGHT, BADGE_IMAGE_WIDTH, BadgeLayerOptions, badgePartImageUrls, badgePartOffset } from '#base/context/groups';
import { useConfigValue } from '#base/context/system';
import { Region, useTextureFromUrl } from '#base/theme';

/**
 * One badge layer: the part's bitmap tinted with the layer's colour, with its mask drawn over it
 * untinted. Flash's `ColorTransform` here is exactly a Pixi tint, so two sprites stand in for a
 * rebuilt bitmap.
 *
 * The layout's bitmaps it is drawn into take no press, so a press reaches the button or part item
 * under it.
 */
export interface GroupBadgePartImageProps {
    /** The part this layer draws, or nothing for an empty layer. */
    part: IBadgePartData | undefined;
    /** The layer's grid cell, which places the part inside the 39x39 badge. */
    options: BadgeLayerOptions;
    /** The badge colour the part is tinted with, `undefined` for the palette's own. */
    color: number | undefined;
}

export const GroupBadgePartImage = ({ part, options, color }: GroupBadgePartImageProps) => {
    const badgePartUrl = useConfigValue<string>('image.library.badgepart.url') ?? '';
    const urls = part ? badgePartImageUrls(badgePartUrl, part.fileName, part.maskFileName) : undefined;
    const texture = useTextureFromUrl(urls?.image);
    const maskTexture = useTextureFromUrl(urls?.mask);

    if (!texture) return null;

    const { x, y } = badgePartOffset(options, texture.width, texture.height);

    return (
        <Region
            pointerTransparent
            layout={{ position: 'absolute', left: 0, top: 0, width: BADGE_IMAGE_WIDTH, height: BADGE_IMAGE_HEIGHT, overflow: 'hidden' }}
        >
            <pixiSprite
                texture={texture}
                tint={color ?? 0xffffff}
                eventMode="none"
                layout={{ position: 'absolute', left: x, top: y, width: texture.width, height: texture.height }}
            />
            {maskTexture && (
                <pixiSprite
                    texture={maskTexture}
                    eventMode="none"
                    layout={{ position: 'absolute', left: x, top: y, width: maskTexture.width, height: maskTexture.height }}
                />
            )}
        </Region>
    );
};
