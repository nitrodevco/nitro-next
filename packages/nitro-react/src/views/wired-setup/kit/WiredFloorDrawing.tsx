/**
 * The drawable tile grid of the "in neighbourhood" selector (`FloorDrawingPreset`): an isometric
 * square of tiles around a root tile.
 *
 * Pressing draws with the current `mode`, dragging draws along the line between pointer positions,
 * and a drag started with Shift held fills the rectangle from its start, redone on every move from
 * the plan the drag started with. Several pointer events can arrive between renders, so the drag
 * works on its own copy of the latest plan and root, not on the props.
 *
 * It has a static width, so it goes inside `WiredFloorEditor` or another centring container.
 * Dragging needs pointer-move events, which only the Pixi target's `Box` forwards.
 */
import { FederatedPointerEvent } from 'pixi.js';
import { useRef } from 'react';

import { Box, LayoutImage, Region, ThemeImage, useLatest } from '#base/theme';
import { drawNeighborhoodTile, FLOOR_DRAW_MODE_ADD_TILE, FLOOR_DRAW_MODE_SET_ROOT_TILE, FloorDrawMode, floorScreenToTile, floorTileToScreen, interpolationPoints, isFloorDrawAllowed, isNeighborhoodTileOccupied, NEIGHBORHOOD_RADIUS, NeighborhoodFloorPlan, neighborhoodVisualizingDimension, neighborhoodVisualizingRadius, TilePoint } from '#base/wired';

import { useWiredFillLayout } from './useWiredFillLayout';
import { useWiredStyle } from './WiredStyleContext';

/** The taken and free tile colours, as tints. */
const TAKEN_TILE_TINT = '#0066cc';
const UNTAKEN_TILE_TINT = '#333333';

const TILE_BASE = LayoutImage('habbo-user-defined-room-events-com/floor_editor_tile_base.png');
const TILE_ENTRY = LayoutImage('habbo-user-defined-room-events-com/floor_editor_tile_entry.png');
const TILE_WIDTH = 18;
const TILE_HEIGHT = 9;

interface Piece {
    key: string;
    x: number;
    y: number;
    src: string;
    tint?: string;
}

interface Drag {
    last: TilePoint;
    /** A Shift drag: where it started and the plan it started with. */
    rect: { start: TilePoint; base: NeighborhoodFloorPlan } | null;
}

export interface WiredFloorDrawingProps {
    plan: NeighborhoodFloorPlan;
    /** Show the 11 x 11 middle instead of all 21 x 21 tiles. */
    smallMode: boolean;
    /** The root tile, relative to the centre (`setRootTile`). */
    rootX: number;
    rootY: number;
    mode: FloorDrawMode;
    onPlanChange: (plan: NeighborhoodFloorPlan) => void;
    /** The root was set by drawing in `set_root_tile` mode. */
    onRootTileChange: (x: number, y: number) => void;
}

export const WiredFloorDrawing = ({ plan, smallMode, rootX, rootY, mode, onPlanChange, onRootTileChange }: WiredFloorDrawingProps) => {
    const style = useWiredStyle();
    const dragRef = useRef<Drag | null>(null);
    const planRef = useLatest(plan);

    const radius = neighborhoodVisualizingRadius(smallMode);
    const dimension = neighborhoodVisualizingDimension(smallMode);
    const planOffset = NEIGHBORHOOD_RADIUS - radius;

    // The bitmap's bounds: the west border corner is its left edge, the north one its top.
    const originX = -floorTileToScreen(-1, dimension).x;
    const originY = -floorTileToScreen(-1, -1).y;
    const width = floorTileToScreen(dimension, -1).x + TILE_WIDTH + originX;
    const height = floorTileToScreen(dimension, dimension).y + TILE_HEIGHT + originY;

    const fillLayout = useWiredFillLayout(width);

    const pieces: Piece[] = [];
    const push = (key: string, tileX: number, tileY: number, src: string, tint?: string) => {
        const screen = floorTileToScreen(tileX, tileY);

        pieces.push({ key, x: screen.x + originX, y: screen.y + originY, src, tint });
    };

    for (let y = 0; y < dimension; y++) {
        for (let x = 0; x < dimension; x++) {
            push(`tile:${x}:${y}`, x, y, TILE_BASE, isNeighborhoodTileOccupied(plan, x + planOffset, y + planOffset) ? TAKEN_TILE_TINT : UNTAKEN_TILE_TINT);
        }
    }

    if ((rootX >= -radius) && (rootX <= radius) && (rootY >= -radius) && (rootY <= radius)) push('root', rootX + radius, rootY + radius, TILE_ENTRY);

    for (let x = 0; x < dimension; x++) {
        push(`n:${x}`, x, -1, LayoutImage('habbo-user-defined-room-events-com/fp_border_N.png'));
        push(`s:${x}`, x, dimension, LayoutImage('habbo-user-defined-room-events-com/fp_border_S.png'));
    }

    for (let y = 0; y < dimension; y++) {
        push(`w:${y}`, -1, y, LayoutImage('habbo-user-defined-room-events-com/fp_border_W.png'));
        push(`e:${y}`, dimension, y, LayoutImage('habbo-user-defined-room-events-com/fp_border_E.png'));
    }

    push('nw', -1, -1, LayoutImage('habbo-user-defined-room-events-com/fp_border_NW.png'));
    push('ne', dimension, -1, LayoutImage('habbo-user-defined-room-events-com/fp_border_NE.png'));
    push('se', dimension, dimension, LayoutImage('habbo-user-defined-room-events-com/fp_border_SE.png'));
    push('sw', -1, dimension, LayoutImage('habbo-user-defined-room-events-com/fp_border_SW.png'));

    /** Draws one tile with the current mode. */
    const applyDraw = (tile: TilePoint) => {
        if (!isFloorDrawAllowed(smallMode, tile.x, tile.y)) return;

        if (mode === FLOOR_DRAW_MODE_SET_ROOT_TILE) return onRootTileChange(tile.x - radius, tile.y - radius);

        planRef.current = drawNeighborhoodTile(planRef.current, smallMode, tile.x, tile.y, mode === FLOOR_DRAW_MODE_ADD_TILE);
    };

    const commit = (before: NeighborhoodFloorPlan) => {
        if (planRef.current !== before) onPlanChange(planRef.current);
    };

    const tileAt = (event: FederatedPointerEvent): TilePoint => {
        const local = event.getLocalPosition(event.currentTarget);

        // Whole pixels, measured from the middle of the width and the bitmap's top, as in Flash.
        return floorScreenToTile(Math.floor(local.x) - Math.trunc(width / 2), Math.floor(local.y));
    };

    const handlePointerDown = (event: FederatedPointerEvent) => {
        const tile = tileAt(event);
        const before = planRef.current;

        dragRef.current = { last: tile, rect: event.shiftKey ? { start: tile, base: before } : null };

        applyDraw(tile);
        commit(before);
    };

    const handlePointerMove = (event: FederatedPointerEvent) => {
        const drag = dragRef.current;

        if (!drag) return;

        const tile = tileAt(event);
        const before = planRef.current;

        if (drag.rect && (mode !== FLOOR_DRAW_MODE_SET_ROOT_TILE)) {
            planRef.current = drag.rect.base;

            for (let x = Math.min(drag.rect.start.x, tile.x); x <= Math.max(drag.rect.start.x, tile.x); x++) {
                for (let y = Math.min(drag.rect.start.y, tile.y); y <= Math.max(drag.rect.start.y, tile.y); y++) applyDraw({ x, y });
            }
        } else {
            if ((drag.last.x !== tile.x) || (drag.last.y !== tile.y)) applyDraw(tile);

            // The tiles between, both ends excluded.
            for (const point of interpolationPoints(drag.last.x, drag.last.y, tile.x, tile.y)) {
                const isEnd = ((point.x === drag.last.x) && (point.y === drag.last.y)) || ((point.x === tile.x) && (point.y === tile.y));

                if (!isEnd) applyDraw(point);
            }
        }

        drag.last = tile;

        commit(before);
    };

    const handlePointerUp = () => {
        dragRef.current = null;
    };

    return (
        <Box
            eventMode="static"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerUpOutside={handlePointerUp}
            layout={{ ...fillLayout, height }}
        >
            <Region
                backgroundColor={style.advancedBackgroundColor}
                layout={{ position: 'absolute', left: 0, top: 0, width, height }}
            />
            {pieces.map(piece => (
                <ThemeImage
                    key={piece.key}
                    src={piece.src}
                    tint={piece.tint}
                    eventMode="none"
                    layout={{ position: 'absolute', left: piece.x, top: piece.y }}
                />
            ))}
        </Box>
    );
};
