/**
 * The user's own figure, whole and facing southeast (`AvatarImageWidget`). The window, and so the
 * slot, takes the image's size; it is empty until the figure has been drawn.
 */
import { useOwnUserFigure, useOwnUserGender } from '#base/context/user';
import { TemplateWindow, TemplateWindows, useAvatarImageTexture } from '#base/theme';

import { hotelViewTemplateId } from './hotelViewTemplate';

/** Southeast. */
const DIRECTION = 2;

export const HotelViewAvatarImageWidget = () => {
    const figure = useOwnUserFigure();
    const gender = useOwnUserGender();
    const image = useAvatarImageTexture(figure || undefined, gender, { direction: DIRECTION });

    const arrange = ({ root }: TemplateWindows) => {
        if (image.texture) root()?.setRectangle(0, 0, image.width, image.height);
    };

    return (
        <TemplateWindow
            id={hotelViewTemplateId('avatar_image')}
            bindings={{
                '': {
                    children: image.texture && (
                        <pixiSprite
                            texture={image.texture}
                            eventMode="none"
                            layout={{ position: 'absolute', left: 0, top: 0, width: image.width, height: image.height }}
                        />
                    ),
                },
            }}
            arrange={arrange}
        />
    );
};
