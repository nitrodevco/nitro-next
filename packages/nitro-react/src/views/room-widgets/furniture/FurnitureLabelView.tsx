import { findTemplateChild, measureTemplateText, TemplateBindings, TemplateElement, templateTextMargins, TemplateWindow, TemplateWindows, useTemplate } from '#base/theme';

/** `FurnitureLabelView`'s layout, from the room UI library's `furniture_label_xml` (a bubble of 142x80). */
const TEMPLATE = 'habbo-room-ui-com/furniture_label_xml';

/** `FurnitureLabelView.PREVIEW_BLEND`: a label shown only while the pointer is over its furni. */
const PREVIEW_BLEND = 0.7;

/** `updateInputSize`'s slack past the text and the field's margins. */
const INPUT_SIZE_SLACK = 4;

export interface FurnitureLabelViewProps {
    text: string;
    /** `FurnitureLabelData.bubbleColor`, `0xRRGGBB`. */
    bubbleColor: number;
    /** Opened by a click on the furni, or always open (`_isOpen || _alwaysOpen`): drawn at full blend. */
    shown: boolean;
    /** Takes the pointer and the caret (`_isOpen || _alwaysOpen && canModify`); since build 140 so does an always open one whose text scrolls. */
    interactive: boolean;
    /** Typing changes the text (`interactive && canModify`); the placeholder shows only then, on an empty label. */
    editable: boolean;
    onChange: (text: string) => void;
    onBlur: () => void;
}

interface InputSize {
    width: number;
    height: number;
    /** `wordWrap`: the text on one line is wider than the input can grow. */
    wraps: boolean;
    /** `maxScrollV > 1`: some of the text's lines are out of the field. */
    scrolls: boolean;
}

/**
 * `updateInputSize`: the input as wide as its text on one line, between its layout's `width_min`
 * and `width_max`, wrapping once the line is wider than that; as tall as the (wrapped) text,
 * between `height_min` and `height_max`. Each measure is the text, the field's margins and 4 more.
 * Build 136 shows the scrollbar when the text has more lines than the field shows (`maxScrollV >
 * 1`); the field shows every line up to its maximum height, so that is a text taller than it.
 */
const getInputSize = (input: TemplateElement, text: string): InputSize => {
    const [ minWidth, maxWidth, minHeight, maxHeight ] = input.limits ?? [ null, null, null, null ];
    const widthFloor = minWidth ?? input.width;
    const widthCap = maxWidth ?? input.width;
    const heightFloor = minHeight ?? input.height;
    const heightCap = maxHeight ?? input.height;
    const margins = templateTextMargins(input);
    const lineWidth = Math.ceil(measureTemplateText(input, text, undefined)?.textWidth ?? 0) + margins.left + margins.right + INPUT_SIZE_SLACK;
    const width = Math.max(widthFloor, Math.min(widthCap, lineWidth));
    const wraps = lineWidth > widthCap;
    const textHeight = Math.ceil(measureTemplateText(input, text, wraps ? Math.max(1, width - margins.left - margins.right) : undefined)?.textHeight ?? 0);
    const fullHeight = textHeight + margins.top + margins.bottom + INPUT_SIZE_SLACK;

    return { width, height: Math.max(heightFloor, Math.min(heightCap, fullHeight)), wraps, scrolls: fullHeight > heightCap };
};

/**
 * One WIRED label's bubble (WIN63-202610121624 `FurnitureLabelView`, layout `furniture_label`):
 * the label's text in the bubble's `input`, in the label's colour, faded while it is only a hover
 * preview; the "Write something here..." placeholder over an empty label its viewer may edit. The
 * input is sized to its text as the text changes (`updateInputSize`), the bubble growing with it,
 * and the scrollbar shows only for a text longer than the input can grow to.
 */
export const FurnitureLabelView = ({ text, bubbleColor, shown, interactive, editable, onChange, onBlur }: FurnitureLabelViewProps) => {
    const template = useTemplate(TEMPLATE);
    const inputElement = template && findTemplateChild(template.elements, 'input');
    const size = inputElement && getInputSize(inputElement, text);

    const bindings: TemplateBindings = {
        label: { color: (0xff000000 | bubbleColor) >>> 0, alpha: shown ? 1 : PREVIEW_BLEND },
        // `tabEnabled` off: Tab does not go to a label over the room (Sulake's constructor sets it so).
        input: { caption: text, tabEnabled: false, wordWrap: !!size?.wraps, onChange: (value) => { if (editable) onChange(value); }, onBlur, disabled: !interactive && !(shown && size?.scrolls) },
        placeholder: { visible: shown && editable && (text.length === 0) },
        scrollbar: { visible: !!size?.scrolls },
    };

    const arrange = ({ find }: TemplateWindows) => {
        const input = find('input');

        if (!input || !size) return;

        input.setRectangle(input.x, input.y, size.width, size.height);
    };

    return (
        <TemplateWindow
            id={TEMPLATE}
            bindings={bindings}
            arrange={arrange}
        />
    );
};
