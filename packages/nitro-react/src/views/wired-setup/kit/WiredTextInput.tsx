/**
 * A one-line text field in the style's `input_template` (`TextInputPreset`).
 *
 * - `width` is the field's own width; the frame adds what the template puts around the field.
 *   Without one (Flash's -1) the input fills; it has a static width only with one.
 * - `maxCharacters` caps the text when above 0, and near the cap illumina shows the "n/max" bubble
 *   over the input (`showsCharLimitWarning`) unless `showCharacterLimit` is off, as for the
 *   leaderboard's column names.
 * - `placeholder` shows at half blend, cut with "...", while the text is empty.
 * - `restrict` is the Flash `TextField.restrict` string.
 */
import { applyTextRestrict } from '#base/wired';

import { WiredInputField } from './WiredInputField';

export interface WiredTextInputProps {
    value: string;
    onChange: (value: string) => void;
    /** Default -1: fills. */
    width?: number;
    /** Default 1000. */
    maxCharacters?: number;
    /** A literal or `${key}`. */
    placeholder?: string;
    /** Default `null`: any character. */
    restrict?: string | null;
    /** Default `true`. */
    editable?: boolean;
    /** A literal or `${key}`. */
    tooltip?: string;
    /** Default `true`. */
    showCharacterLimit?: boolean;
    disabled?: boolean;
}

export const WiredTextInput = ({ value, onChange, width = -1, maxCharacters = 1000, placeholder, restrict = null, editable = true, tooltip, showCharacterLimit = true, disabled = false }: WiredTextInputProps) => (
    <WiredInputField
        value={value}
        onChange={text => onChange(applyTextRestrict(text, restrict))}
        fieldWidth={width}
        maxCharacters={maxCharacters}
        placeholder={placeholder}
        placeholderMode="overflow"
        editable={editable}
        tooltip={tooltip}
        charLimitWarning={showCharacterLimit}
        disabled={disabled}
    />
);
