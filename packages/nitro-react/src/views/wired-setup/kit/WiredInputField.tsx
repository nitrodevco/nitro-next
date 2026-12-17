/**
 * The editable field `TextInputPreset`, `NumberInputPreset` and `TextAreaPreset` share: the
 * style's `input_template` (`WiredInputFrame`) with its `field` inside, the placeholder text
 * Flash lays over the field (half blend, at the field's own position, shown while the field is
 * empty - focused or not), and illumina's `char_limit_warn` bubble. Internal to the kit.
 *
 * The bubble is the template's: a 17px high `border` of style 2 tinted `#222222` at blend 0.7,
 * right-aligned with the input and 20px above it, holding `il_regular_white` text 5px in. Its
 * width follows the text (the template's 49 fits "95/100").
 *
 * `warning` is `NumberInputPreset.updateInvalidState`, for a template with `warning_display`
 * (illumina's since the 2026 revision): the template tinted `invalidInputBackgroundColor` and,
 * centred above it, `error_text` (`il_regular`, 7px in) in a 23px border of style 0 with a
 * rhombus tip under it, 4px over the input. Its width follows the text, as the template's
 * auto-sized border does.
 *
 * A field that is not `editable` shows its text the way the Flash field does with
 * `editable = false`: the same text, no caret.
 */
import { ReactNode } from 'react';

import { Border, Box, Shape, TextInput, ThemeText } from '#base/theme';
import { showsCharLimitWarning } from '#base/wired';

import { useWiredCaption } from './useWiredCaption';
import { useWiredDisabled, wiredDisabledAlpha } from './useWiredDisabled';
import { useWiredTextFormat } from './useWiredTextFormat';
import { WiredFlashLabel } from './WiredFlashLabel';
import { WiredFloatingOverlay } from './WiredFloatingOverlay';
import { WiredInputFrame } from './WiredInputFrame';
import { useWiredStyle } from './WiredStyleContext';
import { WiredText } from './WiredText';

/** `char_limit_warn` in `input_template`: its border's offset from the template's top. */
const WARN_TOP = -20;
const WARN_HEIGHT = 17;
const WARN_PADDING = 5;

/** `warning_display` in illumina's `input_template`, measured from the template's top. */
const ERROR_TOP = -32;
const ERROR_HEIGHT = 23;
const ERROR_PADDING_LEFT = 7;
const ERROR_PADDING_RIGHT = 8;
const ERROR_TEXT_TOP = 4;
/** The tip: a 21x20 rhombus seen through a 7x6 window 1px over the border's bottom edge. */
const ERROR_TIP_TOP = -10;
const ERROR_TIP_WIDTH = 7;
const ERROR_TIP_HEIGHT = 6;
/** `Shape` draws into a 100 unit box stretched to its size; this keeps its stroke at 1px. */
const ERROR_TIP_STROKE = 100 / 21;

export interface WiredInputFieldProps {
    value: string;
    onChange: (value: string) => void;
    /** The params' `width` - the field's own width; negative or absent: the frame fills. */
    fieldWidth?: number;
    /** `TextAreaParam.height` - the whole template's height. */
    height?: number;
    multiline?: boolean;
    /** `maxChars` (only applied when above 0, as Flash does). */
    maxCharacters?: number;
    /** A literal or `${key}`. */
    placeholder?: string;
    /** `TextParam(MODE_OVERFLOW)` for a one-line input, `MODE_MULTILINE` for a text area. */
    placeholderMode?: 'overflow' | 'multiline';
    /** Default `true`. */
    editable?: boolean;
    /** A literal or `${key}`. */
    tooltip?: string;
    /** `updateWarn` - text inputs and text areas show the bubble (when the template has one), number inputs never do. */
    charLimitWarning?: boolean;
    /** `updateInvalidState` - the invalid number message; shown when the template has `warning_display`. */
    warning?: string | null;
    disabled?: boolean;
    /** The field's selection, for a preset that edits around it (`TextAreaPreset.insertText` / `wrapSelection`). */
    selection?: WiredInputFieldSelection;
    /**
     * Drawn at the frame's right edge over its full height, the field ending `trailingWidth` before
     * it - `ValueOrVariableInputPreset`'s icons (`value_or_variable_input_icons`, `layoutInput`).
     */
    trailing?: ReactNode;
    trailingWidth?: number;
}

/** A controlled selection: where the user's selection is reported, and one to apply after an edit. */
export interface WiredInputFieldSelection {
    onChange: (start: number, end: number) => void;
    /** `TextField.setSelection` after an edit made from outside; bump `requestId` to apply it again. */
    after?: { start: number; end: number; requestId: number } | null;
    focused?: boolean;
    onFocusChange?: (focused: boolean) => void;
    /** A key in the field before it edits it; `true` says it was dealt with (`WKE_KEY_DOWN` with its propagation stopped). */
    onKeyDown?: (event: KeyboardEvent) => boolean;
}

export const WiredInputField = ({ value, onChange, fieldWidth, height, multiline = false, maxCharacters = 0, placeholder, placeholderMode = 'overflow', editable = true, tooltip, charLimitWarning = false, warning = null, disabled = false, selection, trailing, trailingWidth = 0 }: WiredInputFieldProps) => {
    const style = useWiredStyle();
    const template = style.templates.input;
    const caption = useWiredCaption();
    const isDisabled = useWiredDisabled(disabled);
    const fieldFormat = useWiredTextFormat({ textStyle: template.textStyle, bold: false, color: template.textColor, height: template.height });
    const showsWarn = charLimitWarning && template.hasCharLimitWarn && showsCharLimitWarning(value.length, maxCharacters);

    const showsError = template.hasWarningDisplay && !!warning;

    // Over the window rather than in it: the bubble is often wider than the dialog, which clips its content.
    const errorOverlay = showsError
        ? (
                <WiredFloatingOverlay>
                    <Box
                        eventMode="none"
                        layout={{ position: 'absolute', left: 0, right: 0, top: ERROR_TOP, height: ERROR_HEIGHT - ERROR_TOP, flexDirection: 'column', alignItems: 'center' }}
                    >
                        <Border
                            variant="0"
                            layout={{ flexDirection: 'row', height: ERROR_HEIGHT, paddingLeft: ERROR_PADDING_LEFT, paddingRight: ERROR_PADDING_RIGHT, paddingTop: ERROR_TEXT_TOP }}
                        >
                            <ThemeText
                                text={warning}
                                textStyle="il_regular"
                            />
                        </Border>
                        <Box layout={{ position: 'absolute', top: ERROR_TIP_TOP - ERROR_TOP, width: ERROR_TIP_WIDTH, height: ERROR_TIP_HEIGHT, overflow: 'hidden' }}>
                            <Shape
                                shape="rhombus"
                                strokeColor="#5a5a5a"
                                strokeThickness={ERROR_TIP_STROKE}
                                layout={{ position: 'absolute', left: -7, top: -15, width: 21, height: 20 }}
                            />
                        </Box>
                    </Box>
                </WiredFloatingOverlay>
            )
        : undefined;

    const overlay = showsWarn
        ? (
                <Box layout={{ position: 'absolute', right: 0, top: WARN_TOP, height: WARN_HEIGHT, flexDirection: 'row' }}>
                    <Border
                        variant="2"
                        tintColor="#222222"
                        blend={0.7}
                        layout={{ flexDirection: 'row', height: WARN_HEIGHT, paddingLeft: WARN_PADDING, paddingRight: WARN_PADDING, paddingTop: 1 }}
                    >
                        <ThemeText
                            text={`${value.length}/${maxCharacters}`}
                            textStyle="il_regular_white"
                        />
                    </Border>
                </Box>
            )
        : undefined;

    return (
        <WiredInputFrame
            fieldWidth={fieldWidth}
            height={height}
            alpha={wiredDisabledAlpha(isDisabled)}
            tooltip={tooltip ? caption(tooltip) : undefined}
            invalid={showsError}
            overlay={(
                <>
                    {overlay ?? errorOverlay}
                    {trailing && (
                        <Box layout={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: trailingWidth, flexDirection: 'row' }}>
                            {trailing}
                        </Box>
                    )}
                </>
            )}
        >
            {editable
                ? (
                        <Box
                            eventMode={isDisabled ? 'none' : 'auto'}
                            layout={{ flexGrow: 1, flexShrink: 1, minWidth: 0, height: '100%', marginRight: trailingWidth }}
                        >
                            <TextInput
                                value={value}
                                onChange={onChange}
                                onSelectionChange={selection?.onChange}
                                selectionAfterChange={selection?.after?.start}
                                selectionEndAfterChange={selection?.after?.end}
                                selectionRequestId={selection?.after?.requestId}
                                focused={selection?.focused}
                                onFocusChange={selection?.onFocusChange}
                                onKeyDown={selection?.onKeyDown}
                                multiline={multiline}
                                maxLength={(maxCharacters > 0) ? maxCharacters : undefined}
                                textStyle={template.textStyle}
                                textColor={template.textColor}
                                // The `field` is a Flash input: its text at the 2px gutter, top left, and
                                // no fill of its own (no `background` var) - what shows under it is the
                                // template's border skin or fill, which `WiredInputFrame` draws, tinted
                                // `invalidInputBackgroundColor` while the number is invalid.
                                flashPlacement
                                alwaysShowSelection
                                backgroundColor={null}
                                focusedBackgroundColor={null}
                                layout={{ width: '100%', height: '100%' }}
                            />
                        </Box>
                    )
                : (
                        <Box layout={{ flexGrow: 1, flexShrink: 1, minWidth: 0, height: '100%', overflow: 'hidden' }}>
                            <WiredFlashLabel
                                text={value}
                                format={fieldFormat}
                            />
                        </Box>
                    )}
            {!value.length && !!placeholder && (
                <Box
                    eventMode="none"
                    layout={{ position: 'absolute', left: 0, top: 0, right: 0, flexDirection: 'column' }}
                >
                    <WiredText
                        text={placeholder}
                        mode={placeholderMode}
                        halfBlend
                    />
                </Box>
            )}
        </WiredInputFrame>
    );
};
