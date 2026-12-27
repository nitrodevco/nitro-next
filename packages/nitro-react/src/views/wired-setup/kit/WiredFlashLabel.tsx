/**
 * One text field of the wired kit, drawn from a Flash text format rather than a `textStyle` key, as
 * the wired templates combine a style with bold, size, underline and colour (see `wiredTextFormat`).
 * Internal to the kit: views use `WiredText` and `WiredHtml`.
 */
import { useMemo } from 'react';

import { BoxLayout, FlashText, FlashTextFormat, FlashTextRun, parseFlashTextMarkup, renderBrowserTextCanvas, renderFlashTextCanvas } from '#base/theme';

export interface WiredFlashLabelProps {
    text: string;
    format: FlashTextFormat;
    /** The text is Flash `htmlText` (`<b>`, `<i>`, `<u>`, `<font color>`, `<br>`). */
    html?: boolean;
    /** Wraps to this field width (gutters included) and makes the bitmap that wide. */
    wrapWidth?: number;
    align?: 'left' | 'center' | 'right';
    alpha?: number;
    layout?: BoxLayout;
}

export const WiredFlashLabel = ({ text, format, html = false, wrapWidth, align = 'left', alpha, layout }: WiredFlashLabelProps) => {
    const rendered = useMemo(() => {
        if (!text.length) return null;

        const runs: FlashTextRun[] = html ? parseFlashTextMarkup(text, format) : [ { text, format } ];
        const options = (wrapWidth !== undefined)
            ? { wordWrap: true, wrapWidth: Math.max(1, wrapWidth - 4), width: Math.max(1, wrapWidth), breakWords: true, align }
            : { align };

        return renderFlashTextCanvas(runs, format, options) ?? renderBrowserTextCanvas(runs, options);
    }, [ text, format, html, wrapWidth, align ]);

    if (!rendered) return null;

    return (
        <FlashText
            rendered={rendered}
            alpha={alpha}
            layout={layout}
        />
    );
};
