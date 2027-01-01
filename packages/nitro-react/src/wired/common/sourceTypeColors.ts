/**
 * The colouring rules of the two source type pickers in a section header (`SourceTypePicker`, the
 * flat strip of the volter and ubuntu styles, and `NewSourceTypePicker`, illumina's segmented
 * buttons), and what both show for a selection they do not offer.
 *
 * Colours are `0xRRGGBB` ints; the kit turns them into CSS strings.
 */
import { VariableExtraSourceTypes } from '@nitrodevco/nitro-packets';

import { WIRED_SOURCE_FURNI, WIRED_SOURCE_USER } from '../WiredElement';
import { lightenColor } from './WiredUtil';

/** An option that is neither selected nor hovered; also the strip's end caps before the first colouring. */
export const SOURCE_TYPE_IDLE_COLOR = 0x222222;

/** An idle segment is left untinted. */
export const NEW_SOURCE_TYPE_IDLE_COLOR = 0xFFFFFF;

/** The colour each source type is drawn in when selected, in both pickers. */
export const sourceTypeBaseColor = (sourceType: number): number => {
    if (sourceType === WIRED_SOURCE_USER) return 0x268E29;

    if (sourceType === WIRED_SOURCE_FURNI) return 0xBA9816;

    if (sourceType === Number(VariableExtraSourceTypes.CONTEXT_SOURCE)) return 0xB05E1E;

    return 0x1D838D;
};

/**
 * Idle grey, otherwise the type's colour, darkened to 86% while hovered (selected or not) and to
 * half while disabled. Each channel is scaled and truncated, as in Flash.
 */
export const sourceTypeOptionColor = (sourceType: number, active: boolean, hovered: boolean, disabled: boolean): number => {
    if (!active && !hovered) return SOURCE_TYPE_IDLE_COLOR;

    const color = sourceTypeBaseColor(sourceType);
    const factor = disabled ? 0.5 : (hovered ? 0.86 : 1);

    if (factor === 1) return color;

    const red = Math.trunc(((color >> 16) & 0xFF) * factor);
    const green = Math.trunc(((color >> 8) & 0xFF) * factor);
    const blue = Math.trunc((color & 0xFF) * factor);

    return (red << 16) + (green << 8) + blue;
};

/** The segment's tint: the type's colour lightened, more so in a dark theme and while only hovered. */
export const newSourceTypeOptionColor = (sourceType: number, active: boolean, hovered: boolean, dark: boolean): number => {
    if (!active && !hovered) return NEW_SOURCE_TYPE_IDLE_COLOR;

    return lightenColor(sourceTypeBaseColor(sourceType), (hovered && !active) ? 1.55 : (dark ? 1.62 : 1.26));
};

/** Channel by channel, `a * b / 255`, truncated. */
const multiplyColors = (a: number, b: number): number => {
    const red = Math.trunc((((a >> 16) & 0xFF) * ((b >> 16) & 0xFF)) / 255);
    const green = Math.trunc((((a >> 8) & 0xFF) * ((b >> 8) & 0xFF)) / 255);
    const blue = Math.trunc(((a & 0xFF) * (b & 0xFF)) / 255);

    return (red << 16) | (green << 8) | blue;
};

export interface NewSourceTypeSegmentState {
    sourceType: number;
    active: boolean;
    hovered: boolean;
}

/**
 * The splitter between two segments takes the colour of the selected segment next to it (or the
 * hovered one, the left winning a tie) over its own `baseColor`.
 */
export const newSourceTypeSplitterColor = (baseColor: number, left: NewSourceTypeSegmentState, right: NewSourceTypeSegmentState, dark: boolean): number => {
    let color = NEW_SOURCE_TYPE_IDLE_COLOR;

    if (left.active || (!right.active && left.hovered)) color = newSourceTypeOptionColor(left.sourceType, left.active, left.hovered, dark);
    else if (right.active || right.hovered) color = newSourceTypeOptionColor(right.sourceType, right.active, right.hovered, dark);

    return multiplyColors(baseColor, color);
};

/**
 * The option a picker shows for `selected`: a selection it does not offer leaves it on its first
 * option. That is the picker's display only; the box keeps and saves the value as it was
 * (`docs/wired.md`, "A source type the picker does not offer"). `VariableUpdate`, whose target is
 * not saved, also retargets its variable picker with it.
 */
export const resolveSourceTypeSelection = (options: readonly number[], selected: number): number => {
    if (options.includes(selected) || (options.length === 0)) return selected;

    return options[0];
};
