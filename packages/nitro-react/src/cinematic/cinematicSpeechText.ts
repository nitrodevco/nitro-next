/**
 * The text of a cinematic speech's card as build 140's `UnknownClass_b4aa8d` sets it: a chat line -
 * its markup, colour and `[a]` columns - in the template's own font, at the size the card takes.
 */
import { findTemplateChild, flashFaceOverride, FlashTextCanvas, FlashTextFormat, HABBO_TEXT_STYLES, parseFlashTextMarkup, renderBrowserTextCanvas, renderFlashTextCanvas, resolveFlashTextFormat, Template, TemplateElement, templateFontSize, templateTextFormat, templateTextStyle, templateWrapWidth } from '@nitrodevco/nitro-theme';
import { applyChatColourToChat, applyChatMarkupToElements, escapeChatMarkup, hasChatTableTabMarkup, layoutChatTabs, measureChatTabCells } from '@nitrodevco/nitro-theme/chat';

import { translate } from '#base/context/system';

import type { CinematicSpeechMeasure } from './cinematicSpeechLayout';

export const CINEMATIC_SPEECH_TEMPLATE = 'habbo-room-ui-com/cinematic_speech_xml';

/** `unk_72c59c`: the line's colour, the card's border too. */
export const CINEMATIC_SPEECH_DARK = 0x24282C;

/** The size the columns' gaps are for (`ChatTabLayout`'s scale 1). */
const COLUMN_FONT_SIZE = 20;

const formatOf = (element: TemplateElement, fontSize?: number, color?: number): FlashTextFormat => {
    const { fontFamily, flash } = templateTextFormat(element);

    return resolveFlashTextFormat({ style: HABBO_TEXT_STYLES[templateTextStyle(element)], field: flash, face: flashFaceOverride(fontFamily), fontSize: templateFontSize(element, fontSize), color });
};

/** Draws a line, or as much of it as shows, at a field's width; in the browser's text while a letter has no glyph of the client's own. */
export const drawCinematicSpeechLine = (element: TemplateElement, markup: string, width: number, fontSize: number, tabStops: readonly number[]): { rendered: FlashTextCanvas; exact: boolean } | undefined => {
    const format = formatOf(element, fontSize, CINEMATIC_SPEECH_DARK);
    const runs = parseFlashTextMarkup(markup, format);
    const options = { wordWrap: true, wrapWidth: templateWrapWidth(width), breakWords: true, tabStops: tabStops.length ? [ ...tabStops ] : undefined };
    const exact = renderFlashTextCanvas(runs, format, options);
    const rendered = exact ?? renderBrowserTextCanvas(runs, options);

    return rendered ? { rendered, exact: !!exact } : undefined;
};

const textWidthOf = (element: TemplateElement | undefined, text: string): number => {
    if (!element || !text.length) return 0;

    const format = formatOf(element);

    return (renderFlashTextCanvas(text, format) ?? renderBrowserTextCanvas([ { text, format } ]))?.textWidth ?? 0;
};

/** Measures a card's texts in its template; nothing for a template without a line. */
export const createCinematicSpeechMeasure = (template: Template): CinematicSpeechMeasure | undefined => {
    const lineElement = findTemplateChild(template.elements, 'speech_text');

    if (!lineElement) return undefined;

    return {
        line: (text, width, fontSize) => {
            const escaped = escapeChatMarkup(text.replace(/&/g, '&amp;'));
            const tableTabs = hasChatTableTabMarkup(escaped);
            const markup = applyChatColourToChat(applyChatMarkupToElements(escaped, CINEMATIC_SPEECH_DARK, tableTabs), CINEMATIC_SPEECH_DARK);
            const tabs = tableTabs ? layoutChatTabs(markup, fontSize / COLUMN_FONT_SIZE, measureChatTabCells(formatOf(lineElement, fontSize, CINEMATIC_SPEECH_DARK))) : null;
            const drawn = { markup: tabs?.markup ?? markup, tabStops: tabs?.tabStops ?? [] };

            return { ...drawn, textHeight: drawCinematicSpeechLine(lineElement, drawn.markup, width, fontSize, drawn.tabStops)?.rendered.textHeight ?? 0 };
        },
        nameWidth: name => textWidthOf(findTemplateChild(template.elements, 'speaker_name'), name),
        nextWidth: () => textWidthOf(findTemplateChild(template.elements, 'next_text'), translate('cinematic.speech.next')),
    };
};
