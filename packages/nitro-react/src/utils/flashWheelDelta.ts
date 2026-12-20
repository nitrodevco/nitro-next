/**
 * A browser wheel event as the Flash `MouseEvent.MOUSE_WHEEL` Habbo's JavaScript client makes of it
 * (`main.js`, `resolveFlashWheelEvent`): its `delta`, positive away from the user, about 3 a notch.
 * The legacy `wheelDelta` (120 a notch) is read where the browser still has it; otherwise the
 * standard `deltaY`, a line counted as 40 pixels and a page as 800, over 40. A wheel turned more
 * sideways than up or down is the horizontal wheel, which is not this event: 0.
 */

/** `scaleLegacyWheelDelta`'s divisor. */
const LEGACY_DELTA_DIVISOR = 40;

/** `scaleStandardWheelDelta`: pixels per delta, and what a line and a page count as. */
const PIXELS_PER_DELTA = 40;
const PIXELS_PER_LINE = 40;
const PIXELS_PER_PAGE = 800;

/** `WheelEvent.deltaMode`. */
const DOM_DELTA_LINE = 1;
const DOM_DELTA_PAGE = 2;

type LegacyWheelEvent = WheelEvent & { wheelDeltaX?: number; wheelDeltaY?: number; wheelDelta?: number };

const scaleLegacyWheelDelta = (value: number) => ((!Number.isFinite(value) || (value === 0)) ? 0 : (value / LEGACY_DELTA_DIVISOR));

const scaleStandardWheelDelta = (value: number, deltaMode: number) => {
    if (!Number.isFinite(value) || (value === 0)) return 0;

    if (deltaMode === DOM_DELTA_LINE) return (value * PIXELS_PER_LINE) / PIXELS_PER_DELTA;
    if (deltaMode === DOM_DELTA_PAGE) return (value * PIXELS_PER_PAGE) / PIXELS_PER_DELTA;

    return value / PIXELS_PER_DELTA;
};

const horizontalDelta = (event: LegacyWheelEvent) => {
    if ((typeof event.wheelDeltaX === 'number') && (event.wheelDeltaX !== 0)) return scaleLegacyWheelDelta(event.wheelDeltaX);

    return (event.deltaX === 0) ? 0 : scaleStandardWheelDelta(-event.deltaX, event.deltaMode);
};

const verticalDelta = (event: LegacyWheelEvent) => {
    const legacy = (typeof event.wheelDeltaY === 'number') ? event.wheelDeltaY : ((typeof event.wheelDelta === 'number') ? event.wheelDelta : 0);

    if (legacy !== 0) return scaleLegacyWheelDelta(legacy);

    return (event.deltaY === 0) ? 0 : scaleStandardWheelDelta(-event.deltaY, event.deltaMode);
};

export const getFlashWheelDelta = (event: WheelEvent): number => {
    const horizontal = horizontalDelta(event);
    const vertical = verticalDelta(event);

    return (Math.abs(horizontal) > Math.abs(vertical)) ? 0 : vertical;
};
