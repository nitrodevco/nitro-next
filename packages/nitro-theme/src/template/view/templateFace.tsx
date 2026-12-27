import { ReactNode } from 'react';

import { Box } from '../../Box';
import { flashBlendMode } from '../../utils';
import { TemplateBinding } from '../templateBindings';
import { TemplateElement } from '../templateData';
import { TemplateRect } from '../templateLayout';
import { BITMAP_FACES } from './faces/bitmapFace';
import { BUTTON_FACES } from './faces/buttonFaces';
import { CHOICE_FACES } from './faces/choiceFaces';
import { DRAWN_FACES, plainFace } from './faces/drawnFaces';
import { FIELD_FACES } from './faces/fieldFace';
import { SKIN_FACES } from './faces/skinFaces';
import { TemplateFace } from './faces/TemplateFace';
import { TEXT_FACES } from './faces/textFace';
import { WIDGET_FACES } from './faces/widgetFaces';
import { FILL } from './templateRects';
import { captionOf, flashBlendTag, tintOf } from './templateValues';
import { TemplateViewContext } from './templateViewContext';

/**
 * A tab's skin is its own style's, `0` when the template omits it, not the tab skin a frame around
 * it hands down.
 */
const TAB_TAGS = new Set([ 'tab_context', 'tab_button' ]);

/** Each window type's face; a type with none is a plain window (`plainFace`). */
const FACES: ReadonlyMap<string, TemplateFace> = new Map(Object.entries({
    ...TEXT_FACES,
    ...FIELD_FACES,
    ...BITMAP_FACES,
    ...WIDGET_FACES,
    ...BUTTON_FACES,
    ...CHOICE_FACES,
    ...SKIN_FACES,
    ...DRAWN_FACES,
}));

const ownFaceOf = (element: TemplateElement, rect: TemplateRect, context: TemplateViewContext, binding: TemplateBinding | undefined, content?: ReactNode): ReactNode => {
    const variant = binding?.style ?? element.style ?? (TAB_TAGS.has(element.tag) ? '0' : undefined);
    const tintColor = tintOf(element, binding);
    const caption = captionOf(element, context, binding);
    const text = caption || undefined;

    return (FACES.get(element.tag) ?? plainFace)({ element, rect, context, binding, content, variant, tintColor, caption, text });
};

/**
 * `content` is the children of a face that holds them itself (`container_button`). A `BLEND_<mode>`
 * tag blends what it draws into what is behind.
 */
export const faceOf = (element: TemplateElement, rect: TemplateRect, context: TemplateViewContext, binding: TemplateBinding | undefined, content?: ReactNode): ReactNode => {
    const face = ownFaceOf(element, rect, context, binding, content);
    const blendMode = face ? flashBlendMode(flashBlendTag(element)) : undefined;

    return blendMode
        ? (
                <Box
                    pointerTransparent
                    blendMode={blendMode}
                    layout={FILL}
                >
                    {face}
                </Box>
            )
        : face;
};
