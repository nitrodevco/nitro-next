/**
 * How large a cinematic speech's card is and where its parts go - `measure` of build 140's
 * `UnknownClass_b4aa8d`: as wide as its line wants within the area, in a wider card and then in
 * smaller letters while it does not fit.
 */
import type { CinematicSpeechContent, CinematicSpeechLayout } from './CinematicSpeech';

const WIDTH = 420;
const WIDE_WIDTH = 560;
const FONT_SIZE = 20;
const MINIMUM_FONT_SIZE = 14;
/** What the card holds besides its line, and what "Next" adds. */
const CHROME_HEIGHT = 76;
const NEXT_HEIGHT = 28;
const TEXT_X = 88;
const TEXT_X_PORTRAIT_RIGHT = 22;
const TEXT_MARGIN = 110;
const MINIMUM_BODY_HEIGHT = 100;
const MARGIN = 22;
export const CINEMATIC_SPEECH_TEXT_Y = 38;
export const CINEMATIC_SPEECH_PORTRAIT_SIZE = 56;

/** The line laid out at a width and size: its markup with its columns' stops, and how high it is. */
export interface CinematicSpeechText {
    markup: string;
    tabStops: readonly number[];
    textHeight: number;
}

export interface CinematicSpeechMeasure {
    line: (text: string, width: number, fontSize: number) => CinematicSpeechText;
    nameWidth: (name: string) => number;
    nextWidth: () => number;
}

const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>' };

/** A markup line's letters, and where each ends in it: what is shown of a line revealed letter by letter. */
export const cinematicSpeechLetters = (markup: string): { letters: string; offsets: number[] } => {
    const offsets = [ 0 ];
    let letters = '';

    for (const { 0: token, index } of markup.matchAll(/<[^>]+>|&(?:amp|lt|gt);|[\s\S]/g)) {
        if (token.startsWith('<')) continue;

        letters += ENTITIES[token] ?? token;
        offsets.push(index + token.length);
    }

    return { letters, offsets };
};

export const layoutCinematicSpeech = (content: CinematicSpeechContent, areaWidth: number, areaHeight: number, measure: CinematicSpeechMeasure): CinematicSpeechLayout => {
    const nextHeight = content.hasNext ? NEXT_HEIGHT : 0;
    let width = Math.min(WIDTH, areaWidth);
    let textWidth = Math.max(40, width - TEXT_MARGIN);
    let fontSize = FONT_SIZE;
    let line = measure.line(content.text, textWidth, fontSize);
    const overflows = () => (line.textHeight + CHROME_HEIGHT + nextHeight) > areaHeight;

    if (overflows() && (width < areaWidth)) {
        width = Math.min(WIDE_WIDTH, areaWidth);
        textWidth = width - TEXT_MARGIN;
        line = measure.line(content.text, textWidth, fontSize);
    }

    while (overflows() && (fontSize > MINIMUM_FONT_SIZE)) line = measure.line(content.text, textWidth, --fontSize);

    const textHeight = Math.ceil(line.textHeight) + 6;
    const bodyHeight = Math.max(MINIMUM_BODY_HEIGHT, CINEMATIC_SPEECH_TEXT_Y + textHeight + 18) + nextHeight;
    const nextWidth = Math.max(60, measure.nextWidth() + 12);

    return {
        width,
        height: bodyHeight + 14,
        bodyHeight,
        text: { x: content.portraitRight ? TEXT_X_PORTRAIT_RIGHT : TEXT_X, width: textWidth, height: textHeight, fontSize },
        markup: line.markup,
        ...cinematicSpeechLetters(line.markup),
        tabStops: line.tabStops,
        portrait: {
            x: content.portraitRight ? (width - CINEMATIC_SPEECH_PORTRAIT_SIZE - 16) : 16,
            y: 34 + Math.max(0, (bodyHeight - nextHeight - 52 - CINEMATIC_SPEECH_PORTRAIT_SIZE) / 2),
        },
        next: { x: width - nextWidth - MARGIN, y: bodyHeight - 36, width: nextWidth },
        nameWidth: Math.min(measure.nameWidth(content.speaker.name) + MARGIN, width - 26),
    };
};
