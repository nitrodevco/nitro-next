import { findTemplateChild, measureTemplateText, TemplateBindings, TemplateElement, templateTextMargins, TemplateWindow, TemplateWindows, useTemplate } from '#base/theme';

const TEMPLATE = 'habbo-room-ui-com/furniture_label_xml';

/** The blend of a label shown only while the pointer is over its furni. */
const PREVIEW_BLEND = 0.7;

/** Slack past the text and the field's margins. */
const INPUT_SIZE_SLACK = 4;

export interface FurnitureLabelViewProps {
    text: string;
    /** `0xRRGGBB`. */
    bubbleColor: number;
    /** Opened by a click on the furni, or always open: drawn at full blend. */
    shown: boolean;
    /** Takes the pointer and the caret: opened, or always open and either editable or scrolling. */
    interactive: boolean;
    /** Typing changes the text; the placeholder shows only then, on an empty label. */
    editable: boolean;
    onChange: (text: string) => void;
    onBlur: () => void;
}

interface InputSize {
    width: number;
    height: number;
    /** The text on one line is wider than the input can grow. */
    wraps: boolean;
    /** Some of the text's lines are out of the field. */
    scrolls: boolean;
}

/**
 * The input is as wide as its text on one line, within its layout's `width_min` and `width_max`,
 * wrapping past that, and as tall as the text, within `height_min` and `height_max`. Each measure
 * adds the field's margins and 4. The field shows every line up to its maximum height, so it scrolls
 * when the text is taller than that.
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
 * One WIRED label's bubble (`furniture_label`). The input is sized to its text as it changes, and
 * the bubble grows with it.
 */
export const FurnitureLabelView = ({ text, bubbleColor, shown, interactive, editable, onChange, onBlur }: FurnitureLabelViewProps) => {
    const template = useTemplate(TEMPLATE);
    const inputElement = template && findTemplateChild(template.elements, 'input');
    const size = inputElement && getInputSize(inputElement, text);

    const bindings: TemplateBindings = {
        label: { color: (0xff000000 | bubbleColor) >>> 0, alpha: shown ? 1 : PREVIEW_BLEND },
        // As in Flash, Tab does not go to a label over the room.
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
