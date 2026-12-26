import { PointData } from 'pixi.js';

/**
 * Where a pointer is on the room, in whole stage pixels: `RoomDesktop.canvasMouseHandler` takes it into
 * `int`s before the room sees it (Habbo's JS port rounds it in `main.js`'s `resolveCanvasPoint`). A finger,
 * or any pointer at a fractional device ratio, is between pixels, and a drag adds its moves to the canvas
 * offset: the offset's fraction then changed with every move, and as each sprite is snapped to its pixel
 * from that offset (`snapRoomSpriteCoordinate`), furni at different heights went over to the next pixel at
 * different moments and shook against each other and the floor.
 */
export const roomPointerPoint = ({ x, y }: PointData): PointData => ({ x: Math.trunc(x), y: Math.trunc(y) });
