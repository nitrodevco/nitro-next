/**
 * What the holidays' dialog header draws at a moment: a sky with fireworks, or from 26 December the
 * city with its celebration, under falling snow. All of it is placed from the picture's right and
 * bottom edges, so a wider header shows more of the sky.
 */

export const WIRED_HOLIDAY_FPS = 16;

/** The bitmaps' sizes. */
const SKY = { width: 768, height: 160 };
const SNOW = { width: 768, height: 448 };
const SHADE = { width: 108, height: 56 };
const FIREWORKS = { width: 48, height: 48, columns: 24, rows: 3, seconds: 6, sheetRowsPerShow: 1 };
const CELEBRATION = { width: 96, height: 64, columns: 16, rows: 16, seconds: 15, sheetRowsPerShow: 4 };

/** The snow sways this far to each side. */
const SNOW_SWAY = 7;
/** The snow's pattern repeats after this many pixels. */
const SNOW_PERIOD = 64;

/** What the text needs beside it to stay clear of the fireworks. */
const FIREWORKS_ROOM = 94;
const SHADE_MIN_HEIGHT = 72;
const SHADE_MAX_WIDTH = 360;

export interface WiredHolidayPoint {
    x: number;
    y: number;
}

export interface WiredHolidayRect extends WiredHolidayPoint {
    width: number;
    height: number;
}

export interface WiredHolidayHeaderInput {
    /** The header's background. */
    width: number;
    height: number;
    newYear: boolean;
    /** The name's widest line, with no gutters. */
    textWidth: number;
    hasSourceTypeSelector: boolean;
}

export interface WiredHolidayHeaderLayout {
    /** Where the picture is on the header's background. */
    picture: WiredHolidayRect;
    /** Where the bitmaps' corners go in the picture. */
    background: WiredHolidayPoint;
    shade: WiredHolidayPoint | null;
}

export interface WiredHolidayHeaderFrame {
    /** One frame of the sheet: where it goes in the picture, and where it is in the sheet. */
    sheet: { at: WiredHolidayRect; from: WiredHolidayPoint } | null;
    /** The corner of each layer of snow. */
    snow: WiredHolidayPoint[];
}

/** From 26 December until the end of January, in UTC. */
export const isWiredNewYear = (date: Date = new Date()): boolean => (date.getUTCMonth() === 0) || ((date.getUTCMonth() === 11) && (date.getUTCDate() >= 26));

/** `null` while the header has no size. */
export const wiredHolidayHeaderLayout = ({ width, height, newYear, textWidth, hasSourceTypeSelector }: WiredHolidayHeaderInput): WiredHolidayHeaderLayout | null => {
    const picture = { width: Math.min(width, SNOW.width - ((SNOW_SWAY + 1) * 2)), height: Math.min(height, SKY.height) };

    if ((picture.width <= 0) || (picture.height <= 0)) return null;

    const crowded = ((textWidth + FIREWORKS_ROOM) > picture.width) || ((picture.height > SHADE_MIN_HEIGHT) && (picture.width < SHADE_MAX_WIDTH)) || hasSourceTypeSelector;

    return {
        picture: { x: width - picture.width, y: height - picture.height, ...picture },
        background: { x: picture.width - SKY.width, y: picture.height - SKY.height },
        shade: (!newYear && crowded) ? { x: picture.width - SHADE.width, y: picture.height - SHADE.height } : null,
    };
};

/** `tick` counts `WIRED_HOLIDAY_FPS` to the second. */
export const wiredHolidayHeaderFrame = (tick: number, picture: { width: number; height: number }, newYear: boolean): WiredHolidayHeaderFrame => {
    const sheet = newYear ? CELEBRATION : FIREWORKS;
    const period = WIRED_HOLIDAY_FPS * sheet.seconds;
    const show = Math.floor(tick / period);
    const step = tick % period;
    const steps = sheet.columns * sheet.sheetRowsPerShow;
    const index = (show * steps) + step;

    return {
        sheet: (step < steps)
            ? {
                    at: {
                        x: newYear ? (picture.width - sheet.width) : (picture.width - (((show % 2) === 0) ? 77 : 67)),
                        y: newYear ? 0 : 2,
                        width: sheet.width,
                        height: sheet.height,
                    },
                    from: { x: (index % sheet.columns) * sheet.width, y: (Math.floor(index / sheet.columns) % sheet.rows) * sheet.height },
                }
            : null,
        snow: Array.from({ length: newYear ? 1 : 2 }, (_, layer) => ({
            x: -(SNOW_SWAY + 1 + Math.round(SNOW_SWAY * Math.sin((tick / 27) + layer))),
            y: picture.height + ((tick * (layer + 1)) % SNOW_PERIOD) - (((layer + 1) * SNOW.height) / 2),
        })),
    };
};

/** `rect` split where `over` covers it: the part under it, if any, and the parts beside it. */
export const splitWiredHolidayRect = (rect: WiredHolidayRect, over: WiredHolidayRect): { covered: WiredHolidayRect | null; rest: WiredHolidayRect[] } => {
    const left = Math.max(rect.x, over.x);
    const top = Math.max(rect.y, over.y);
    const right = Math.min(rect.x + rect.width, over.x + over.width);
    const bottom = Math.min(rect.y + rect.height, over.y + over.height);

    if ((right <= left) || (bottom <= top)) return { covered: null, rest: [ rect ] };

    return {
        covered: { x: left, y: top, width: right - left, height: bottom - top },
        rest: [
            { ...rect, height: top - rect.y },
            { ...rect, y: bottom, height: rect.y + rect.height - bottom },
            { x: rect.x, y: top, width: left - rect.x, height: bottom - top },
            { x: right, y: top, width: rect.x + rect.width - right, height: bottom - top },
        ].filter(part => (part.width > 0) && (part.height > 0)),
    };
};
