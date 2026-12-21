import { Container, Filter, Point, Texture } from 'pixi.js';

import { IRoomGeometry } from './IRoomGeometry';
import { IRoomObject, IRoomObjectSprite, ISortableSprite } from './object';
import { RoomObjectSpriteData } from './utils';

/**
 * What build 145's `RoomEngine.objectInitialized` (the `:screenshot` command) answers
 * `RoomSpriteCanvas.takeScreenShot` for one room object: how its sprites go into the picture.
 */
export interface IRoomScreenShotObject {
    /**
     * `visible` is drawn; `bounds` is not drawn, but the picture is still sized to take it in;
     * `hidden` is neither (the tile cursor, the selection arrow).
     */
    visibility: 'visible' | 'bounds' | 'hidden';
    /** `unk_64e603`: one sprite of the object left out entirely - an avatar's typing bubble. */
    hiddenSprite?: IRoomObjectSprite;
    /** `unk_6eafea`: one sprite counted in the size but not drawn - an avatar's shadow, under `noshadows`. */
    boundsSprite?: IRoomObjectSprite;
    /**
     * `avatarImage`: build 145 draws a shown avatar from its image without the hover glow or the
     * variable holder look. Here those looks are filters on the avatar sprite, so these come off
     * its avatar sprites instead.
     */
    avatarFilters?: readonly Filter[];
    /** `unk_6e1058`: filters taken off every sprite of the object - a furni's own (the chooser's tint, the wired looks). */
    filters?: readonly Filter[];
}

/** Build 145's `takeScreenShot` object filter: asked once for each object; `undefined` draws it as it is. */
export type RoomScreenShotObjectFilter = (object: IRoomObject) => IRoomScreenShotObject | undefined;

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
    /**
     * Build 147's `RoomSpriteCanvas.takeScreenShot`: the room's sprites drawn onto a new texture
     * filled with `backgroundColor` (ARGB, 0 transparent). With `view`, the canvas as it shows -
     * its size, zoom and scroll; otherwise every sprite of the room at scale 1, unflipped, in a
     * texture just big enough for them. The room's temporary highlighter planes are never drawn, the
     * chooser's hover tint comes off, and lights are drawn with their brightness as alpha, so they
     * show over a transparent ground. `objectFilter` decides object by object. With `crop` the
     * texture is cut to the pixels drawn, then laid over `backgroundColor`.
     */
    takeScreenShot(backgroundColor?: number, view?: boolean, objectFilter?: RoomScreenShotObjectFilter, crop?: boolean): Texture | undefined;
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
