import { ReactNode } from 'react';

import { Box, BoxLayout } from '../../../Box';
import { Region } from '../../../Region';
import { ThemeText } from '../../../ThemeText';
import { FLASH_INVERT_COLOR, flashBlendMode } from '../../../utils';
import { isMarkupTemplateText, measureTemplateText, templateFontSize, templateTextFormat, templateTextStyle, templateWrapWidth, withBoundBold } from '../../measureTemplateText';
import { TemplateBinding } from '../../templateBindings';
import { TemplateElement } from '../../templateData';
import { TemplateRect, templateTextMargins } from '../../templateLayout';
import { TemplateFieldScroll } from '../../TemplateScroll';
import { FILL } from '../templateRects';
import { TemplateScrolledField } from '../TemplateScrolledField';
import { captionOf, dynamicRoleOf, flashBlendTag, flashBool, flashColor, flashString } from '../templateValues';
import { TemplateViewContext } from '../templateViewContext';
import { TemplateFace } from './TemplateFace';

const textOf = (element: TemplateElement, rect: TemplateRect, context: TemplateViewContext, binding: TemplateBinding | undefined): ReactNode => {
    const label = element.tag === 'label';
    const formatted = withBoundBold(element, binding?.bold);
    const style = templateTextStyle(element);
    const textColor = binding?.color ?? element.vars.text_color;
    // An inverting text inverts what is behind it whatever its colour: drawn white under `difference`.
    const inverts = (flashBlendTag(element) === 'invert') && !!flashBlendMode('invert');
    const color = inverts ? FLASH_INVERT_COLOR : (label ? textColor !== undefined : !!flashColor(textColor)?.hex && textColor !== '0x0' && textColor !== 0) ? flashColor(textColor)?.hex : undefined;
    const wordWrap = !label && flashBool(element.vars.word_wrap);
    const autoSize = flashString(element.vars.auto_size) ?? (label ? 'left' : 'none');
    const align = autoSize === 'center' || autoSize === 'right' ? autoSize : undefined;
    const { fontFamily, flash: layoutFlash } = templateTextFormat(formatted);
    const etched = binding?.etchingColor === undefined ? layoutFlash : { ...layoutFlash, etchingColor: binding.etchingColor || undefined };
    const positioned = binding?.etchingPosition === undefined ? etched : { ...etched, etchingPosition: binding.etchingPosition };
    const flash = binding?.underline === undefined ? positioned : { ...positioned, underline: binding.underline };
    const text = captionOf(element, context, binding);

    if (!text) return null;

    // `TextLabelController`: a label draws its text inside its margins. A text's field goes at its
    // margins too (`TextSkinRenderer.draw`: `tx = margins.left`, `ty = margins.top`), the field as
    // wide as the window less them - but a centred one is centred on the whole window.
    const ownMargins = templateTextMargins(element);
    const margins = (!label && autoSize === 'center') ? { ...ownMargins, left: 0, right: 0 } : ownMargins;
    const fieldWidth = Math.max(0, rect.width - margins.left - margins.right);
    const markup = (binding?.htmlText !== undefined) || isMarkupTemplateText(element);
    // Each window draws into a buffer of its own size (`WindowRendererItem.render`), so a field wider
    // than its window - a centred or right-aligned one, which keeps its window's width
    // (`TextController.refreshTextImage`) - is cut at the window's edges: the effects widget's
    // centred one-line `no_effects` text. Masked only when it overflows - its floored width, as the
    // window takes it - to keep masks few.
    const clipped = !label && ((autoSize === 'none') || (Math.floor(measureTemplateText(formatted, text, wordWrap ? fieldWidth : undefined, markup, binding?.styleSheet, rect.fontSize)?.width ?? 0) > fieldWidth));
    // `TextController.background`: the `TextField` fills its rect in its `backgroundColor` - the
    // window's colour (`set color`), white when it has none. A label has no field background.
    // A binding's `color` is the text's colour (`textColor` above), so it fills the field only when
    // the binding itself asks for a background: the infostand's white name over its dark `color`. A
    // binding's `backgroundColor` is the window's colour apart from the text's (`roc_room_thumbnail`'s
    // `tile_size_txt`, whose code sets both), and fills the field whatever the layout says: also a
    // forum quote's grey field (`MessageListView.addTextBlock`: `color = 0xFFCCCCCC`, `background = true`).
    const background = label
        ? undefined
        : (binding?.backgroundColor !== undefined)
                ? flashColor(binding.backgroundColor)
                : ((binding?.background ?? element.background) ? (flashColor(binding?.background ? (binding.color ?? element.color) : element.color) ?? { hex: '#ffffff', alpha: 1 }) : undefined);

    const fieldHeight = Math.max(0, rect.height - margins.top - margins.bottom);
    const textAt = (layout: BoxLayout | undefined, clip: boolean) => (
        <ThemeText
            text={text}
            textStyle={style}
            textOptions={{ fill: color, fontFamily, fontSize: templateFontSize(element, rect.fontSize), wordWrap: wordWrap || undefined, wordWrapWidth: wordWrap ? templateWrapWidth(fieldWidth) : undefined, align }}
            flashFormat={flash.etchingColor ? { ...flash, etchingPosition: flash.etchingPosition ?? 'bottom' } : flash}
            markup={markup || undefined}
            styleSheet={binding?.styleSheet}
            onLink={binding?.onLink}
            clip={clip || undefined}
            crop={binding?.crop ? fieldWidth : undefined}
            dynamicRole={dynamicRoleOf(element)}
            verticalAlign="top"
            layout={layout}
        />
    );

    /*
     * A text a layout's scrollbar scrolls (`TextController` as its `IScrollableWindow`, the habbo pages
     * viewer's `content`): the field is the viewport and its whole text the content, moved by the
     * scroll it shares with the scrollbar - and by the wheel (`mouse_wheel_enabled`, on by default).
     */
    const fieldOf = (scroll?: TemplateFieldScroll) => {
        const vertical = scroll?.vertical;

        if (label || !vertical) return textAt({ position: 'absolute', left: margins.left, top: margins.top, width: fieldWidth, height: fieldHeight }, clipped);

        const wheel = element.vars.mouse_wheel_enabled === undefined || flashBool(element.vars.mouse_wheel_enabled);

        return (
            <Box
                ref={vertical.viewportRef}
                // Pixi delivers a wheel only to an interactive container.
                eventMode={wheel ? 'static' : undefined}
                onWheel={wheel ? event => vertical.onWheel(event) : undefined}
                // Yoga lays a row out by default; `flex-start` keeps the content its text's height rather than stretched to the field's.
                layout={{ position: 'absolute', left: margins.left, top: margins.top, width: fieldWidth, height: fieldHeight, overflow: 'hidden', flexDirection: 'row', alignItems: 'flex-start' }}
            >
                <Box
                    ref={vertical.contentRef}
                    layout={{ position: 'relative', marginTop: -vertical.scrollOffset, flexShrink: 0, width: fieldWidth }}
                >
                    {/* Sized by its own text, as `TextInput`'s content is: the content box is as tall as the whole text. */}
                    {textAt(undefined, false)}
                </Box>
            </Box>
        );
    };

    const withBackground = (field: ReactNode) => (background
        ? (
                <>
                    <Region
                        backgroundColor={background.hex}
                        layout={FILL}
                    />
                    {field}
                </>
            )
        : field);

    if (label) return withBackground(fieldOf());

    return (
        <TemplateScrolledField
            element={element}
            store={context.scroll}
            scrollV={binding?.scrollV}
        >
            {scroll => withBackground(fieldOf(scroll))}
        </TemplateScrolledField>
    );
};

const textFace: TemplateFace = ({ element, rect, context, binding }) => textOf(element, rect, context, binding);

/** The text windows (`TextController`, `TextLabelController`, `HTMLTextController`, `TextLinkController`). */
export const TEXT_FACES: Readonly<Record<string, TemplateFace>> = {
    text: textFace,
    label: textFace,
    formatted_text: textFace,
    html: textFace,
    link: textFace,
};
