/**
 * The tile plan the "in neighbourhood" selector draws (`NeighborhoodFloor`): a 21 x 21 square around
 * a root tile, of which the editor shows all of it or, in small mode, the 11 x 11 middle.
 *
 * A plan is an immutable value in the element's form, and every edit returns a new one. The buffer
 * of a shift-drag rectangle is the plan the drag started from, which `WiredFloorDrawing` holds for
 * the length of the drag.
 *
 * A plan is indexed `plan[x][y]`, the centre at `[NEIGHBORHOOD_RADIUS][NEIGHBORHOOD_RADIUS]`;
 * `SpiralUtils` turns it into int params.
 */
import { parseSpiralVector, SpiralPlan } from './SpiralUtils';

export const NEIGHBORHOOD_RADIUS = 10;
export const NEIGHBORHOOD_SMALL_RADIUS = 5;
/** The side of the full plan. */
export const NEIGHBORHOOD_DIMENSION = (NEIGHBORHOOD_RADIUS * 2) + 1;

export type NeighborhoodFloorPlan = SpiralPlan;

/** No params is an empty plan. */
export const createNeighborhoodFloorPlan = (intParams: readonly number[] = []): NeighborhoodFloorPlan =>
    parseSpiralVector(intParams, NEIGHBORHOOD_RADIUS);

/** In plan coordinates (`0 .. NEIGHBORHOOD_DIMENSION - 1`). */
export const isNeighborhoodTileOccupied = (plan: NeighborhoodFloorPlan, x: number, y: number): boolean => plan[x]?.[y] ?? false;

/** Returns the same plan when the tile already has that state. */
export const setNeighborhoodTileOccupied = (plan: NeighborhoodFloorPlan, x: number, y: number, occupied: boolean): NeighborhoodFloorPlan => {
    if ((x < 0) || (y < 0) || (x >= plan.length) || (y >= plan[x].length)) return plan;

    if (plan[x][y] === occupied) return plan;

    return plan.with(x, plan[x].with(y, occupied));
};

/** Whether nothing is drawn outside the 11 x 11 middle. */
export const isNeighborhoodSmallModeAllowed = (plan: NeighborhoodFloorPlan): boolean => {
    for (let x = -NEIGHBORHOOD_RADIUS; x <= NEIGHBORHOOD_RADIUS; x++) {
        for (let y = -NEIGHBORHOOD_RADIUS; y <= NEIGHBORHOOD_RADIUS; y++) {
            const outside = (x < -NEIGHBORHOOD_SMALL_RADIUS) || (x > NEIGHBORHOOD_SMALL_RADIUS) || (y < -NEIGHBORHOOD_SMALL_RADIUS) || (y > NEIGHBORHOOD_SMALL_RADIUS);

            if (outside && isNeighborhoodTileOccupied(plan, x + NEIGHBORHOOD_RADIUS, y + NEIGHBORHOOD_RADIUS)) return false;
        }
    }

    return true;
};

export const neighborhoodVisualizingRadius = (smallMode: boolean): number => smallMode ? NEIGHBORHOOD_SMALL_RADIUS : NEIGHBORHOOD_RADIUS;

export const neighborhoodVisualizingDimension = (smallMode: boolean): number => (neighborhoodVisualizingRadius(smallMode) * 2) + 1;

/** What a press on the drawing does. */
export const FLOOR_DRAW_MODE_ADD_TILE = 'add_tile';
export const FLOOR_DRAW_MODE_REMOVE_TILE = 'remove_tile';
export const FLOOR_DRAW_MODE_SET_ROOT_TILE = 'set_root_tile';

export type FloorDrawMode = typeof FLOOR_DRAW_MODE_ADD_TILE | typeof FLOOR_DRAW_MODE_REMOVE_TILE | typeof FLOOR_DRAW_MODE_SET_ROOT_TILE;

/** Where a tile's 18 x 9 bitmap goes; the tile grid is isometric, 16 x 8 a step. */
export const floorTileToScreen = (x: number, y: number): { x: number; y: number } => ({ x: 8 * ((x - y) + 1), y: 4 * (x + y + 1) });

/**
 * Truncates towards zero, as Flash's `int()` does, so the half tile outside an edge still hits the
 * edge tile.
 */
export const floorScreenToTile = (screenX: number, screenY: number): { x: number; y: number } => {
    const column = screenX / 16;
    const row = screenY / 8;

    return { x: Math.trunc((row + column) - 1), y: Math.trunc((row - column) - 1) };
};

/** `x` / `y` are tiles of the visible square, `0 .. dimension - 1`. */
export const isFloorDrawAllowed = (smallMode: boolean, x: number, y: number): boolean => {
    const dimension = neighborhoodVisualizingDimension(smallMode);

    return (x >= 0) && (y >= 0) && (x < dimension) && (y < dimension);
};

/** Sets or clears a visible tile in the full plan. */
export const drawNeighborhoodTile = (plan: NeighborhoodFloorPlan, smallMode: boolean, x: number, y: number, occupied: boolean): NeighborhoodFloorPlan => {
    if (!isFloorDrawAllowed(smallMode, x, y)) return plan;

    const offset = NEIGHBORHOOD_RADIUS - neighborhoodVisualizingRadius(smallMode);

    return setNeighborhoodTileOccupied(plan, x + offset, y + offset, occupied);
};
