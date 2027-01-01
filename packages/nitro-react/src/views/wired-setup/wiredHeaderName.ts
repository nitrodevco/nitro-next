/** The illumina header's name: two lines, the first in small upper case. */
import { FLASH_TEXT_GUTTER, layoutFlashTextBlock } from '#base/theme';
import { WiredStyle } from '#base/wired';

import { wiredTextFormat } from './kit/wiredTextFormat';

export const ILLUMINA_TYPE_FONT_SIZE = 11;
export const ILLUMINA_NAME_SPACING = -2;
export const ILLUMINA_NAME_LEFT = 3;
export const ILLUMINA_NAME_TOP = 3;

/** Only the first two pieces are kept, as with AS3's `split(":", 2)`. */
export const getWiredNameParts = (name: string): [ string, string ] => {
    const parts = name.split(':').slice(0, 2);

    while (parts.length < 2) parts.push('');

    return [ parts[0].toUpperCase(), parts[1].replace(/^ +/, '') ];
};

/** Where the illumina header's two lines of text are, from the header's top left, in a name box of this size. */
export const wiredHeaderNameRect = (style: WiredStyle, name: string, box: { width: number; height: number }, hasSourceTypeSelector: boolean) => {
    const widths = getWiredNameParts(name).flatMap((text, index) => {
        const format = wiredTextFormat(style.templates.textBold, { fontSize: index ? style.headerNameFontSize : ILLUMINA_TYPE_FONT_SIZE });
        const wrapWidth = Math.floor(box.width) - (FLASH_TEXT_GUTTER * 2);

        return (wrapWidth > 0) ? (layoutFlashTextBlock(text, format, { wordWrap: true, wrapWidth, breakWords: true }) ?? []).map(line => line.width) : [];
    });
    const rowHeight = hasSourceTypeSelector ? Math.max(box.height, style.templates.sourceTypeSelector.height) : box.height;
    const top = ILLUMINA_NAME_TOP + ILLUMINA_NAME_SPACING;

    return {
        x: style.headerMargin + ILLUMINA_NAME_LEFT,
        y: style.headerMargin + Math.floor((rowHeight - box.height) / 2) + top,
        width: Math.ceil(Math.max(0, ...widths)) + (FLASH_TEXT_GUTTER * 2),
        height: Math.max(0, box.height - top),
    };
};
