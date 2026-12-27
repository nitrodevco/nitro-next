/**
 * The floor plan editor's working model (`FloorPlanCache`), as plain functions over the height map
 * text.
 *
 * The model is the string the server sends and takes back: rows separated by `\r`, one character per
 * tile, `x` for no tile, else the height in base 33, so one character covers all thirty levels. The
 * rows are kept as an array and joined on save.
 *
 * Every function that grows or writes the map takes the limits, since they are checked on each
 * write: the area cap only applies without the `BUILDER_AT_WORK` perk, the axis cap always.
 */

/** How many heights the editor draws, and the length of its colour map. */
export const FLOOR_PLAN_LEVELS = 30;

/** The tile budget without the `BUILDER_AT_WORK` perk. */
export const FLOOR_PLAN_MAX_AREA = 3025;

/** Neither side may pass this, perk or not. */
export const FLOOR_PLAN_MAX_AXIS_LENGTH = 64;

/** The character a tile with no floor carries. */
const EMPTY_TILE = 'x';

/** Base of the height characters. */
const HEIGHT_RADIX = 33;

export interface FloorPlanTile {
    x: number;
    y: number;
}

/**
 * `rows` is mutated in place by the write helpers: a caller holds one for the duration of a draw and
 * hands the finished rows to the store, rather than rebuilding the map per pointer move.
 */
export interface FloorPlanModel {
    rows: string[];
    width: number;
    height: number;
    /** Tiles the room refuses to change because something is standing on them (`RoomOccupiedTilesMessage`). */
    reserved: boolean[][];
    /** The `BUILDER_AT_WORK` perk lifts the area cap. */
    largeFloorPlansAllowed: boolean;
    /**
     * Set by a growth the limits refused. The caller then raises
     * `${floor.plan.editor.size.limit.exceeded}` once per received map and stops the drag.
     *
     * Only a map the server would not send (rows of unequal length) can get here, since
     * `allowDrawAt` already refuses a tile the limits cannot hold. Kept because Flash has it.
     */
    sizeLimitReached: boolean;
}

/**
 * The width is the first row's length, the height the rows before the first empty one. A map with
 * rows of differing length is the server's to answer for, as in Flash.
 */
const measure = (rows: string[]) => {
    if (!rows.length) return { width: -1, height: -1 };

    let height = 0;

    for (const row of rows) {
        if (!row.length) break;

        height++;
    }

    return { width: rows[0].length, height };
};

export const setFloorPlanReservedTiles = (model: FloorPlanModel, tiles: FloorPlanTile[]) => {
    model.reserved = [];

    for (let y = 0; y < model.height; y++) model.reserved.push(new Array<boolean>(Math.max(model.width, 0)).fill(false));

    for (const tile of tiles) {
        const row = model.reserved[tile.y];

        if (row && (tile.x >= 0) && (tile.x < row.length)) row[tile.x] = true;
    }
};

/** Empty rows of the received text are dropped. */
export const createFloorPlanModel = (text: string, options: { reserved?: FloorPlanTile[]; largeFloorPlansAllowed?: boolean } = {}): FloorPlanModel => {
    const rows = text.split('\r').filter(row => (row.length > 0));
    const { width, height } = measure(rows);

    const model: FloorPlanModel = {
        rows,
        width,
        height,
        reserved: [],
        largeFloorPlansAllowed: options.largeFloorPlansAllowed ?? false,
        sizeLimitReached: false,
    };

    setFloorPlanReservedTiles(model, options.reserved ?? []);

    return model;
};

/**
 * Puts back the buffered rows and measures them again. The reserved tiles are left as they are, as
 * in Flash: a row it grew stays longer than the map, and `isFloorPlanTileReserved` tolerates that.
 */
export const resetFloorPlanRows = (model: FloorPlanModel, rows: string[]) => {
    const { width, height } = measure(rows);

    model.rows = [ ...rows ];
    model.width = width;
    model.height = height;
};

/** A working copy, so a draw can be thrown away by simply not committing it. */
export const cloneFloorPlanModel = (model: FloorPlanModel): FloorPlanModel => ({
    ...model,
    rows: [ ...model.rows ],
    reserved: model.reserved.map(row => [ ...row ]),
});

/** Every row followed by `\r`, the way the server sent it. */
export const floorPlanModelText = (model: FloorPlanModel): string => model.rows.map(row => `${row}\r`).join('');

/** A tile outside the map was never reserved. */
export const isFloorPlanTileReserved = (model: FloorPlanModel, x: number, y: number): boolean => model.reserved[y]?.[x] ?? false;

/** -1 for no tile, and for anything off the map. */
export const getFloorPlanHeightAt = (model: FloorPlanModel, x: number, y: number): number => {
    if ((x < 0) || (x >= model.width) || (y < 0) || (y >= model.height)) return -1;

    const character = model.rows[y].charAt(x);

    return (character === EMPTY_TILE) ? -1 : parseInt(character, HEIGHT_RADIX);
};

/** The perk lifts the area cap, not the axis cap. */
const checkSizeLimits = (model: FloorPlanModel, width: number, height: number): boolean =>
    !((!model.largeFloorPlansAllowed && (((width - 1) * (height - 1)) > FLOOR_PLAN_MAX_AREA)) || (width > FLOOR_PLAN_MAX_AXIS_LENGTH) || (height > FLOOR_PLAN_MAX_AXIS_LENGTH));

/**
 * The first row and column belong to the door: a tile may only be drawn there while it would be the
 * only filled one in both, which keeps the entry tile on the map's edge.
 */
const isDoorTileAllowedAt = (model: FloorPlanModel, x: number, y: number): boolean => {
    for (let row = 0; row < model.height; row++) {
        if ((row !== y) && (model.rows[row].charAt(0) !== EMPTY_TILE)) return false;
    }

    for (let column = 0; column < model.width; column++) {
        if ((column !== x) && (model.rows[0].charAt(column) !== EMPTY_TILE)) return false;
    }

    return true;
};

/** Flash passes the two axes the other way round; both caps are the same number, so it reads the same. */
const allowDrawAt = (model: FloorPlanModel, x: number, y: number): boolean => {
    if (!checkSizeLimits(model, y + 1, x + 1)) return false;

    if ((x === 0) || (y === 0)) return isDoorTileAllowedAt(model, x, y);

    return true;
};

/** One more empty tile on every row, unless the size limit refuses it. */
const addColumn = (model: FloorPlanModel): boolean => {
    if (!checkSizeLimits(model, model.width + 1, model.height)) {
        model.sizeLimitReached = true;

        return false;
    }

    for (let y = 0; y < model.height; y++) {
        if (!model.rows[y].length) continue;

        model.rows[y] += EMPTY_TILE;
        model.reserved[y].push(false);
    }

    model.width++;

    return true;
};

/** One more empty row, unless the size limit refuses it. */
const addRow = (model: FloorPlanModel): boolean => {
    if (!checkSizeLimits(model, model.width, model.height + 1)) {
        model.sizeLimitReached = true;

        return false;
    }

    model.rows.push(EMPTY_TILE.repeat(model.width));
    model.reserved.push(new Array<boolean>(model.width).fill(false));
    model.height++;

    return true;
};

/**
 * Grows the map to reach the tile, then writes it unless the door rules or an occupied tile say no.
 * A height below zero clears the tile.
 */
export const setFloorPlanHeightAt = (model: FloorPlanModel, x: number, y: number, height: number): boolean => {
    if ((x < 0) || (y < 0)) return false;
    if (!allowDrawAt(model, x, y)) return false;

    while (x >= model.width) {
        if (!addColumn(model)) return false;
    }

    while (y >= model.height) {
        if (!addRow(model)) return false;
    }

    if (isFloorPlanTileReserved(model, x, y)) return false;

    const character = (height < 0) ? EMPTY_TILE : height.toString(HEIGHT_RADIX);
    const row = model.rows[y];

    model.rows[y] = row.substring(0, x) + character + row.substring(x + 1);

    return true;
};

/** In the order of the five buttons above the map. */
export const FLOOR_PLAN_DRAW_MODES = [ 'add_tile', 'remove_tile', 'increase_height', 'decrease_height', 'set_enter_tile' ] as const;

export type FloorPlanDrawMode = typeof FLOOR_PLAN_DRAW_MODES[number];

/**
 * The modes that change an existing tile do nothing where there is no floor. Only the entry mode
 * returns anything: the tile it moved the door to, or null if it did not move.
 */
export const applyFloorPlanDraw = (model: FloorPlanModel, x: number, y: number, mode: FloorPlanDrawMode, drawingHeight: number): FloorPlanTile | null => {
    switch (mode) {
        case 'add_tile':
            setFloorPlanHeightAt(model, x, y, drawingHeight);
            break;
        case 'remove_tile':
            setFloorPlanHeightAt(model, x, y, -1);
            break;
        case 'increase_height': {
            const height = getFloorPlanHeightAt(model, x, y);

            if (height >= 0) setFloorPlanHeightAt(model, x, y, Math.min(FLOOR_PLAN_LEVELS - 1, height + 1));
            break;
        }
        case 'decrease_height': {
            const height = getFloorPlanHeightAt(model, x, y);

            if (height >= 0) setFloorPlanHeightAt(model, x, y, Math.max(0, height - 1));
            break;
        }
        case 'set_enter_tile': {
            if (getFloorPlanHeightAt(model, x, y) >= 0) return { x, y };
            break;
        }
    }

    return null;
};

/**
 * The shift-drag rectangle grows the map to its far corner before filling it. No alert is raised;
 * the drag shrinks the rectangle until it fits.
 */
export const expandFloorPlanTo = (model: FloorPlanModel, x: number, y: number): { columns: boolean; rows: boolean } => {
    const wasLimitReached = model.sizeLimitReached;

    let columns = true;
    let rows = true;

    while (columns && (x >= model.width)) columns = addColumn(model);
    while (rows && (y >= model.height)) rows = addRow(model);

    model.sizeLimitReached = wasLimitReached;

    return { columns, rows };
};
