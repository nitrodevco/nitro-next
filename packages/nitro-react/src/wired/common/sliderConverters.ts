/**
 * How a slider's int param reads as text and back (`slider_converter`). `precision` and
 * `endsWithFive` also configure the number input next to the slider's title.
 */
import { toInt } from './WiredUtil';

export interface WiredSliderConverter {
    /** The displayed text back to the int param. */
    toIntParam: (text: string) => number;
    /** The int param as displayed text. */
    toText: (value: number) => string;
    /** Decimals of the number input (negative: that many forced trailing zeros). */
    precision: number;
    /** The number input shows the value times five and only accepts a last digit of 0 or 5. */
    endsWithFive: boolean;
}

/** The value as it is. */
export const SLIDER_CONVERTER_ECHO: WiredSliderConverter = {
    toIntParam: text => toInt(Number(text)),
    toText: value => value.toString(),
    precision: 0,
    endsWithFive: false,
};

/** Steps of 0.05 s shown as seconds: `38.8`, `0.05`, `2`. */
export const SLIDER_CONVERTER_PRECISE_DELAY: WiredSliderConverter = {
    toIntParam: text => Math.round(Number(text) * 20),
    toText: (value) => {
        const ms = value * 50;
        const seconds = toInt(ms / 1000);
        const rest = ms % 1000;

        if (rest === 0) return String(seconds);

        return `${seconds}.${((rest % 100) === 0) ? String(rest / 100) : (((rest < 100) ? '0' : '') + String(rest / 10))}`;
    },
    precision: 2,
    endsWithFive: true,
};

/** Half second pulses shown as seconds. */
export const SLIDER_CONVERTER_PULSES: WiredSliderConverter = {
    toIntParam: text => Math.round(Number(text) * 2),
    toText: (value) => {
        const seconds = Math.floor(value / 2);

        return ((value % 2) === 0) ? `${seconds}` : `${seconds}.5`;
    },
    precision: 1,
    endsWithFive: true,
};

/** Steps of five seconds. */
export const SLIDER_CONVERTER_SECONDS5: WiredSliderConverter = {
    toIntParam: text => Math.round(Number(text) / 5),
    toText: value => String(value * 5),
    precision: 0,
    endsWithFive: true,
};

/** Hundredths shown with two decimals. */
export const SLIDER_CONVERTER_HUNDREDTH: WiredSliderConverter = {
    toIntParam: text => Math.round(Number(text) * 100),
    toText: value => (value / 100).toFixed(2),
    precision: 2,
    endsWithFive: false,
};

/** Steps of fifty milliseconds. */
export const SLIDER_CONVERTER_MILLISECONDS50: WiredSliderConverter = {
    toIntParam: text => toInt(Number(text) / 50),
    toText: value => `${value * 50}`,
    precision: -1,
    endsWithFive: true,
};

/** A count, with one value (`unlimitedValue`) standing for "no limit". */
export const createSliderConverterCountOrUnlimited = (unlimitedValue: number): WiredSliderConverter => ({
    toIntParam: text => toInt(Number(text)),
    toText: value => ((value === unlimitedValue) ? '∞' : `${value}`),
    precision: 0,
    endsWithFive: false,
});
