import { IGuildEditorData } from '@nitrodevco/nitro-packets';

import { BADGE_BASE_LAYER_INDEX, BADGE_IMAGE_HEIGHT, BADGE_IMAGE_WIDTH, BadgeLayerOptions } from '#base/context/groups';
import { BoxLayout, Region } from '#base/theme';

import { GroupBadgePartImage } from './GroupBadgePartImage';

/**
 * The badge being edited (`guild_badge` of `badge_editor`). Layer 0 draws from `baseParts`, the rest
 * from `layerParts`; a layer with no part is left out.
 */
export interface GroupBadgePreviewProps {
    layers: BadgeLayerOptions[];
    editorData: IGuildEditorData | undefined;
    layout?: BoxLayout;
}

export const GroupBadgePreview = ({ layers, editorData, layout }: GroupBadgePreviewProps) => (
    <Region layout={{ width: BADGE_IMAGE_WIDTH, height: BADGE_IMAGE_HEIGHT, overflow: 'hidden', ...layout }}>
        {layers.map((options) => {
            const parts = (options.layerIndex === BADGE_BASE_LAYER_INDEX) ? editorData?.baseParts : editorData?.layerParts;
            const part = (options.partIndex >= 0) ? parts?.[options.partIndex] : undefined;

            if (!part) return null;

            return (
                <GroupBadgePartImage
                    key={options.layerIndex}
                    part={part}
                    options={options}
                    color={editorData?.badgeColors[options.colorIndex]?.color}
                />
            );
        })}
    </Region>
);
