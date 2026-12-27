/**
 * A text whose content is Flash `htmlText`: `<b>`, `<i>`, `<u>`, `<font color="#rrggbb">` and `<br>`
 * (`HtmlPreset`).
 */
import { BoxLayout } from '#base/theme';

import { WiredText, WiredTextMode } from './WiredText';

export interface WiredHtmlProps {
    /** A literal or Flash's `${localization.key}` form, as `htmlText`. */
    text: string;
    /** Default `multiline`. */
    mode?: WiredTextMode;
    /** Has no effect, as text drawn into the canvas cannot be selected. Accepted for the ports' sake. */
    selectable?: boolean;
    color?: string | null;
    disabled?: boolean;
    layout?: BoxLayout;
}

export const WiredHtml = ({ text, mode = 'multiline', color, disabled, layout }: WiredHtmlProps) => (
    <WiredText
        text={text}
        mode={mode}
        color={color}
        disabled={disabled}
        html
        layout={layout}
    />
);
