/**
 * A button's label edited in place: its text in a centred field of the label's own style with a line under
 * it (`UnknownClass_cf036c.unk_803f03`), in the region that lies over the button.
 */
import { Box, measureEmptyTemplateText, measureTemplateText, Region, TemplateElement, TextInput, TextStyleKey, useTemplateWindowRect } from '#base/theme';

const SIDE_MARGIN = 8;
const LINE_BOTTOM = 5;
/** What a field needs past its text: its gutters and the caret. */
const FIELD_PADDING = 6;

export interface WiredUiLabelInputProps {
    value: string;
    onChange: (value: string) => void;
    onKeyDown: (event: KeyboardEvent) => boolean;
    onBlur: () => void;
    textStyle: TextStyleKey;
    textColor: string;
    lineColor: string;
    maxLength: number;
}

export const WiredUiLabelInput = ({ value, onChange, onKeyDown, onBlur, textStyle, textColor, lineColor, maxLength }: WiredUiLabelInputProps) => {
    const rect = useTemplateWindowRect();

    if (!rect) return null;

    const label: TemplateElement = { tag: 'label', x: 0, y: 0, width: 0, height: 0, vars: { text_style: textStyle }, children: [] };
    const innerWidth = rect.width - (SIDE_MARGIN * 2);
    const fieldHeight = measureEmptyTemplateText(label)?.height ?? rect.height;
    const fieldWidth = Math.min(innerWidth, Math.ceil(measureTemplateText(label, value, undefined)?.textWidth ?? 0) + FIELD_PADDING);

    return (
        <Box layout={{ position: 'absolute', left: 0, top: 0, width: rect.width, height: rect.height }}>
            <TextInput
                value={value}
                onChange={onChange}
                onKeyDown={onKeyDown}
                focused
                onFocusChange={(focused) => {
                    if (!focused) onBlur();
                }}
                selectionAfterChange={0}
                selectionEndAfterChange={value.length}
                selectionRequestId={1}
                maxLength={maxLength}
                textStyle={textStyle}
                textColor={textColor}
                flashPlacement
                backgroundColor={null}
                focusedBackgroundColor={null}
                layout={{ position: 'absolute', left: SIDE_MARGIN + Math.floor((innerWidth - fieldWidth) / 2), top: Math.floor((rect.height - fieldHeight) / 2), width: fieldWidth, height: fieldHeight }}
            />
            <Region
                backgroundColor={lineColor}
                layout={{ position: 'absolute', left: SIDE_MARGIN, top: rect.height - LINE_BOTTOM, width: innerWidth, height: 1 }}
            />
        </Box>
    );
};
