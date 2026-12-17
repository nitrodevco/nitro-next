import { Container, Point, Texture } from 'pixi.js';

import { IRoomGeometry } from './IRoomGeometry';
import { IRoomObject, ISortableSprite } from './object';
import { RoomObjectSpriteData } from './utils';

export interface IRoomRenderingCanvas {
    dispose(): void;
    initialize(width: number, height: number): void;
    setMask(flag: boolean): void;
    setBackgroundVisible(flag: boolean): void;
    /**
     * The colour every sprite of the canvas is multiplied by, except the lights (sprites drawn with
     * the `add` or `screen` blend): a room dimmer that keeps the furniture lights unchanged. White is none.
     */
    setSpriteColor(color: number): void;
    /** Whether the canvas paints its black backing (`setBackgroundVisible`). */
    readonly backgroundVisible: boolean;
    /** Not Flash's: a canvas drawn inside another room canvas's room layer leaves the half-size zoom pass to that canvas. */
    setCompositedByParent(flag: boolean): void;
    readonly compositedByParent: boolean;
    setScale(scale: number, point?: Point, offsetPoint?: Point): void;
    setFlip(flipped: boolean, point?: Point, offsetPoint?: Point): void;
    /**
     * Build 140's `RoomEngine.unk_a0ac31`: an offset laid over the canvas's own for a shake - the one
     * before it is taken off first, and a change of scale or flip works on the canvas without it.
     */
    setTemporaryOffset(x: number, y: number): void;
    readonly temporaryOffsetX: number;
    readonly temporaryOffsetY: number;
    render(time: number, update?: boolean): void;
    update(): void;
    skipSpriteVisibilityChecking(): void;
    resumeSpriteVisibilityChecking(): void;
    getPlaneSortableSprites(): ISortableSprite[];
    handleMouseEvent(
        x: number,
        y: number,
        type: string,
        altKey: boolean,
        ctrlKey: boolean,
        shiftKey: boolean,
        buttonDown: boolean,
    ): boolean;
    /**
     * Build 116's `RoomSpriteCanvas.unk_286b30`: every object a sprite is hit for at the screen point,
     * front-most first and each once - with a tolerance, a pixel within that many of the point counts.
     */
    getRoomObjectsAt(x: number, y: number, tolerance?: number): IRoomObject[];
    /**
     * Build 135's `RoomSpriteCanvas.unk_8a41b3`: the object the chooser row under the pointer tints
     * from the next frame on, none for `null`; `avatarOnly` (a user's or bot's) tints only its avatar
     * sprites, at 0.8 alpha.
     */
    setHighlightedObject(object: IRoomObject | null, avatarOnly: boolean): void;
    getSortableSpriteList(): RoomObjectSpriteData[];
    getDisplayAsTexture(): Texture | undefined;
    moveLeft(): void;
    moveRight(): void;
    moveUp(): void;
    moveDown(): void;
    removeFromCache(identifier: number): void;
    geometry: IRoomGeometry;
    master: Container | undefined;
    display: Container | undefined;
    screenOffsetX: number;
    screenOffsetY: number;
    scale: number;
    readonly isFlipped: boolean;
    /** Flash `fpsCounterEnabled`: the fps, frame time and ping text in the canvas's bottom right corner. */
    fpsCounterEnabled: boolean;
    /** Flash `pingMs`: the latency the fps counter shows on its first line; below 0 it shows none. */
    pingMs: number;
    width: number;
    height: number;
}
