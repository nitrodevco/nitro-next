/**
 * The help window's message input (`help_message`, an `IlluminaInputWidget`): multiline, with no
 * submit button and a grey placeholder while empty.
 */
import { Border, TextInput, ThemeText } from '#base/theme';

/** The input's offset in the widget. */
const INPUT_X = 5;
const INPUT_Y = 5;
const EMPTY_COLOR = '#888888';

export interface HelpMessageInputProps {
    value: string;
    onChange: (value: string) => void;
    maxChars: number;
    emptyMessage: string;
    width: number;
    height: number;
}

export const HelpMessageInput = ({ value, onChange, maxChars, emptyMessage, width, height }: HelpMessageInputProps) => (
    <Border
        variant="105"
        layout={{ position: 'absolute', left: 0, top: 0, width, height }}
    >
        {!value.length && (
            <ThemeText
                text={emptyMessage}
                textStyle="il_regular"
                textOptions={{ fill: EMPTY_COLOR }}
                layout={{ position: 'absolute', left: INPUT_X + 1, top: INPUT_Y }}
            />
        )}
        <TextInput
            value={value}
            onChange={text => onChange(text.slice(0, maxChars))}
            maxLength={maxChars}
            multiline
            textStyle="il_regular"
            backgroundColor={null}
            focusedBackgroundColor={null}
            flashPlacement
            layout={{ position: 'absolute', left: INPUT_X, top: INPUT_Y, width: width - (INPUT_X * 2), height: height - (INPUT_Y * 2) }}
        />
    </Border>
);
