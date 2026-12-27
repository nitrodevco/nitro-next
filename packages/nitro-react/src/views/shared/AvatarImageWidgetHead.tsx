/**
 * A head drawn into a template's `avatar_image` widget (`only_head`, optionally `cropped`), facing
 * the widget's `avatar_image:direction`: southeast unless the layout names another.
 */
import { AvatarGenderType } from '@nitrodevco/nitro-api';

import { useAvatarImageTexture } from '#base/theme';

/** Southeast. */
const DEFAULT_DIRECTION = 2;

export interface AvatarImageWidgetHeadProps {
    figure: string;
    cropped: boolean;
    /** The widget's direction: 2 is `southeast`, 4 `southwest`. */
    direction?: number;
}

export const AvatarImageWidgetHead = ({ figure, cropped, direction = DEFAULT_DIRECTION }: AvatarImageWidgetHeadProps) => {
    const head = useAvatarImageTexture(figure, AvatarGenderType.Male, { headOnly: true, cropped, direction });

    if (!head.texture) return null;

    return (
        <pixiSprite
            texture={head.texture}
            eventMode="none"
            layout={{ position: 'absolute', left: 0, top: 0, width: head.width, height: head.height }}
        />
    );
};
