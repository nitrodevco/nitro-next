/**
 * The window manager's `running_number` widget (`RunningNumberWidget`): a number that counts up to
 * `number`, one per `updateFrequency` ms, zero-padded to `digits`. It never runs down.
 * `initialNumber` shows a number at once and counts from there; without one it counts from 0, and
 * the field keeps the layout's text until its first step. The field auto-sizes and widens the
 * widget. Flash's `color_style` changes nothing, so it is not here.
 */
import { GetTicker } from '@nitrodevco/nitro-renderer';
import { Ticker } from 'pixi.js';
import { useEffect, useRef, useState } from 'react';

import { TemplateWindow } from './TemplateWindow';

export interface RunningNumberWidgetProps {
    /** The number it runs to. */
    number: number;
    /** Shown at once, and run from. */
    initialNumber?: number;
    /** 8 by default. */
    digits?: number;
    /** 50 ms by default. */
    updateFrequency?: number;
}

/** The number as a `uint`, zero-padded to `digits`. */
const fieldValue = (value: number, digits: number) => String(Math.max(0, Math.trunc(value))).padStart(digits, '0');

export const RunningNumberWidget = ({ number, initialNumber, digits = 8, updateFrequency = 50 }: RunningNumberWidgetProps) => {
    const [ shown, setShown ] = useState<{ initial: number | undefined; value: number | undefined }>({ initial: initialNumber, value: initialNumber });
    const millis = useRef(0);

    // A new `initialNumber` is shown at once.
    if (shown.initial !== initialNumber) setShown({ initial: initialNumber, value: initialNumber ?? shown.value });

    const displayed = shown.value ?? 0;
    const running = displayed < number;

    useEffect(() => {
        if (!running) return;

        const update = (ticker: Ticker) => {
            millis.current += ticker.deltaMS;

            if (millis.current <= updateFrequency) return;

            const step = millis.current / updateFrequency;

            millis.current -= updateFrequency;
            setShown(previous => ({ ...previous, value: Math.min(number, (previous.value ?? 0) + step) }));
        };

        GetTicker().add(update);

        return () => {
            GetTicker().remove(update);
        };
    }, [ running, number, updateFrequency ]);

    return (
        <TemplateWindow
            id="habbo-window-manager-com/running_number_xml"
            bindings={(shown.value === undefined) ? undefined : { number_field: { caption: fieldValue(shown.value, digits), setCaptionAfterBuild: true } }}
        />
    );
};
