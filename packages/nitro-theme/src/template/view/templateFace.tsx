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
 * The tab windows, whose skin is their own style's: a layout's `style="0"` is left out of the
 * template, and a tab without one is style 0 - as `templateSkinKey` and the caption layout take it -
 * not the tab skin a frame around it hands down (the group editor's tabs, drawn style 3).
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
    // A caption as plain text: the component draws it in its variant's text style (`wrapTextChildren`).
    const text = caption || undefined;

    return (FACES.get(element.tag) ?? plainFace)({ element, rect, context, binding, content, variant, tintColor, caption, text });
};

/**
 * What an element draws of its own, filling its rect, under its children. `content` is the children
 * of a face that holds them itself (`container_button`). A window's `BLEND_<mode>` tag blends what it
 * draws into what is behind it (`flashBlendMode`).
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
