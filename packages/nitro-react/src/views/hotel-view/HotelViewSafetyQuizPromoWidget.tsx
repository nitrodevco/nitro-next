/**
 * The strip inviting the user to the safety quiz (`SafetyQuizPromoWidget`), with their own head.
 *
 * The layout's root sits 186 pixels in. A widget slot keeps that offset and counts it into its width;
 * the bottom slot does not.
 *
 * Not ported: the safety booklet, so `safety_quiz_button` does nothing.
 */
import { useOwnUserFigure, useOwnUserGender } from '#base/context/user';
import { Box, findTemplateChild, TemplateWindow, useAvatarImageTexture, useTemplateLibrary } from '#base/theme';

import { HOTEL_VIEW_LIBRARY, hotelViewTemplate, hotelViewTemplateId } from './hotelViewTemplate';

/** South. */
const AVATAR_DIRECTION = 3;

export interface HotelViewSafetyQuizPromoWidgetProps {
    /** In the bottom slot, which puts the window at its placeholder's place. */
    bottomSlot: boolean;
}

export const HotelViewSafetyQuizPromoWidget = ({ bottomSlot }: HotelViewSafetyQuizPromoWidgetProps) => {
    const figure = useOwnUserFigure();
    const gender = useOwnUserGender();
    const head = useAvatarImageTexture(figure || undefined, gender, { headOnly: true, direction: AVATAR_DIRECTION });
    const template = hotelViewTemplate(useTemplateLibrary(HOTEL_VIEW_LIBRARY), 'safety_quiz_promo');
    // A widget slot keeps the window's own offset.
    const rootX = (template && findTemplateChild(template.elements, 'safety_quiz_overlay')?.x) ?? 0;

    return (
        <Box layout={{ flexShrink: 0, paddingLeft: bottomSlot ? 0 : rootX }}>
            <TemplateWindow
                id={hotelViewTemplateId('safety_quiz_promo')}
                bindings={{
                    avatar: {
                        children: head.texture && (
                            <pixiSprite
                                texture={head.texture}
                                eventMode="none"
                                layout={{ position: 'absolute', left: 0, top: 0, width: head.width, height: head.height }}
                            />
                        ),
                    },
                }}
            />
        </Box>
    );
};
