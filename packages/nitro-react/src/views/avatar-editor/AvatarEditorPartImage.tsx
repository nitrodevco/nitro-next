/**
 * What a part cell's `bitmap` shows (`AvatarEditorGridPartItem`): the part's thumbnail, centred and
 * tinted by the figure's colours, the download icon while its library downloads, or the remove icon
 * in the clear cell. A part that cannot be worn shows at a fifth of its alpha.
 */
import { IPartColor } from '@nitrodevco/nitro-api';
import { AlphaFilter } from 'pixi.js';

import { PartThumbnailRequest, usePartThumbnail } from '#base/hooks';
import { Box, LayoutImage, ThemeImage } from '#base/theme';

export interface AvatarEditorPartImageProps {
    /** Its thumbnail is requested, and its library downloaded, when the cell mounts. */
    part: PartThumbnailRequest;
    setType: string;
    /** The figure's selected colours: layer `n` of the thumbnail is tinted by `colors[n - 1]`. */
    colors: (IPartColor | undefined)[];
    usesColors: boolean;
    isClear: boolean;
    disabled: boolean;
}

/** The size of `thumb_template`'s `bitmap`. */
const CELL = 50;

const CENTERED = { stretchedX: false, stretchedY: false, pivot: 'center' } as const;

/**
 * A part that cannot be worn fades as one bitmap: a container's `alpha` would fade each colour
 * layer on its own, their overlaps showing through one another. One instance serves every cell, as
 * a filter keeps no state about what it is on.
 */
const DISABLED_FILTER = new AlphaFilter({ alpha: 0.2 });

export const AvatarEditorPartImage = ({ part, setType, colors, usesColors, isClear, disabled }: AvatarEditorPartImageProps) => {
    const thumbnail = usePartThumbnail(isClear ? undefined : part, setType);

    if (isClear || !thumbnail) {
        return (
            <ThemeImage
                src={LayoutImage(isClear ? 'habbo-window-manager-com/avatar_editor_generic_remove_selection.png' : 'habbo-window-manager-com/avatar_editor_avatar_editor_download_icon.png')}
                bitmap={CENTERED}
                layout={{ position: 'absolute', left: 0, width: CELL, top: 0, height: CELL }}
            />
        );
    }

    return (
        <Box
            filters={disabled ? DISABLED_FILTER : undefined}
            layout={{ position: 'absolute', left: Math.trunc((CELL - thumbnail.width) / 2), top: Math.trunc((CELL - thumbnail.height) / 2), width: thumbnail.width, height: thumbnail.height }}
        >
            {thumbnail.layers.map((layer, index) => (
                <pixiSprite
                    key={index}
                    texture={layer.texture}
                    tint={(usesColors && (layer.colorLayerIndex > 0)) ? (colors[layer.colorLayerIndex - 1]?.rgb ?? 0xffffff) : 0xffffff}
                    eventMode="none"
                    layout={{ position: 'absolute', left: layer.x, top: layer.y, width: layer.texture.width, height: layer.texture.height }}
                />
            ))}
        </Box>
    );
};
