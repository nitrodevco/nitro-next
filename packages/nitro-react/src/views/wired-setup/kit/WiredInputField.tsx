/**
 * The editable field shared by the text input, number input and text area: the style's
 * `input_template` (`WiredInputFrame`) with its field inside, the placeholder text Flash lays over
 * the field (half blend, shown while the field is empty, focused or not), and illumina's
 * `char_limit_warn` bubble. Internal to the kit.
 *
 * The bubble is right-aligned with the input and above it, and its width follows the text.
 *
 * `warning` is the invalid number message, for a template with `warning_display`: the template is
 * tinted `invalidInputBackgroundColor` and the text is centred above it, in a border with a tip
 * under it, as wide as the text needs.
 *
 * A field that is not `editable` shows the same text with no caret, as in Flash.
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

/** The character limit bubble's offset from the template's top. */
const WARN_TOP = -20;
const WARN_HEIGHT = 17;
const WARN_PADDING = 5;

/** The warning's offset from the template's top. */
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
    /** The field's own width; negative or absent, the frame fills. */
    fieldWidth?: number;
    /** The whole template's height. */
    height?: number;
    multiline?: boolean;
    /** Only applied above 0, as in Flash. */
    maxCharacters?: number;
    /** A literal or `${key}`. */
    placeholder?: string;
    /** `overflow` for a one-line input, `multiline` for a text area. */
    placeholderMode?: 'overflow' | 'multiline';
    /** Default `true`. */
    editable?: boolean;
    /** A literal or `${key}`. */
    tooltip?: string;
    /**
     * Text inputs and text areas show the character limit bubble (when the template has one); number
     * inputs never do.
     */
    charLimitWarning?: boolean;
    /** The invalid number message; shown when the template has `warning_display`. */
    warning?: string | null;
    disabled?: boolean;
    /** The field's selection, for a preset that edits around it. */
    selection?: WiredInputFieldSelection;
    /**
     * Drawn at the frame's right edge over its full height, the field ending `trailingWidth` before
     * it (the icons of `ValueOrVariableInputPreset`).
     */
    trailing?: ReactNode;
    trailingWidth?: number;
}

/** A controlled selection: where the user's selection is reported, and one to apply after an edit. */
export interface WiredInputFieldSelection {
    onChange: (start: number, end: number) => void;
    /** A selection to apply after an edit made from outside; bump `requestId` to apply it again. */
    after?: { start: number; end: number; requestId: number } | null;
    focused?: boolean;
    onFocusChange?: (focused: boolean) => void;
    /** A key in the field before it edits it; `true` says it was dealt with. */
    onKeyDown?: (event: KeyboardEvent) => boolean;
}

export const WiredInputField = ({ value, onChange, fieldWidth, height, multiline = false, maxCharacters = 0, placeholder, placeholderMode = 'overflow', editable = true, tooltip, charLimitWarning = false, warning = null, disabled = false, selection, trailing, trailingWidth = 0 }: WiredInputFieldProps) => {
    const style = useWiredStyle();
    const template = style.templates.input;
    const caption = useWiredCaption();
    const isDisabled = useWiredDisabled(disabled);
    const fieldFormat = useWiredTextFormat({ textStyle: template.textStyle, bold: false, color: template.textColor, height: template.height });
    const { charLimitWarn, warningDisplay } = template;
    const showsWarn = charLimitWarning && !!charLimitWarn && showsCharLimitWarning(value.length, maxCharacters);
    const showsError = !!warningDisplay && !!warning;

    // Over the window rather than in it: the bubble is often wider than the dialog, which clips its content.
    const errorOverlay = showsError
        ? (
                <WiredFloatingOverlay>
                    <Box
                        eventMode="none"
                        layout={{ position: 'absolute', left: 0, right: 0, top: ERROR_TOP, height: ERROR_HEIGHT - ERROR_TOP, flexDirection: 'column', alignItems: 'center' }}
                    >
                        <Border
                            variant={warningDisplay.variant}
                            tintColor={warningDisplay.color ?? undefined}
                            layout={{ flexDirection: 'row', height: ERROR_HEIGHT, paddingLeft: ERROR_PADDING_LEFT, paddingRight: ERROR_PADDING_RIGHT, paddingTop: ERROR_TEXT_TOP }}
                        >
                            <ThemeText
                                text={warning}
                                textStyle={warningDisplay.textStyle}
                                textOptions={warningDisplay.textColor ? { fill: warningDisplay.textColor } : undefined}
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
                        variant={charLimitWarn.variant}
                        tintColor={charLimitWarn.color ?? undefined}
                        blend={0.7}
                        layout={{ flexDirection: 'row', height: WARN_HEIGHT, paddingLeft: WARN_PADDING, paddingRight: WARN_PADDING, paddingTop: 1 }}
                    >
                        <ThemeText
                            text={`${value.length}/${maxCharacters}`}
                            textStyle={charLimitWarn.textStyle}
                            textOptions={charLimitWarn.textColor ? { fill: charLimitWarn.textColor } : undefined}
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
                                // A Flash input: its text at the 2px gutter, top left, and no fill
                                // of its own. The template's border skin or fill shows under it,
                                // which `WiredInputFrame` draws and tints while the number is
                                // invalid.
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
