/**
 * The room engine's side of four chat commands of `ChatInputWidgetHandler`, each reading the room
 * it acts on itself:
 *
 * - `:showstats` - `RoomEngine.setFpsCounterEnabled(true)`: the active canvas's fps counter;
 * - `:hidemouse` - `Mouse.hide()` / `Mouse.show()` and `RoomEngine.toggleTileCursorVisibility`;
 * - `:screenshot` / `:ss` - `RoomEngine.objectInitialized` (build 147's `createScreenShot`): the
 *   room canvas saved as a PNG;
 * - `:demonictriggers` - every wired trigger's sprites inverted, or no longer.
 *
 * `:hidemouse` and `:demonictriggers` toggle flags the handler holds. Flash makes a handler for
 * each room it shows, so both start over in every room; they do here too.
 */
import { IRoom, IRoomObjectSpriteVisualization, IRoomScreenShotObject, RoomObjectCategoryEnum, RoomObjectUserType, RoomObjectUserTypeUtils, RoomObjectVariableEnum } from '@nitrodevco/nitro-api';
import { AvatarVisualization, FurnitureVisualization, ObjectTileCursorUpdateMessage, Room, TextureUtils } from '@nitrodevco/nitro-renderer';
import { ColorMatrixFilter, Filter } from 'pixi.js';

import { GetRoomBackgroundFill } from '#base/components/room/roomBackgroundColor';
import { GetRoomOverlayColor } from '#base/components/room/roomViewColor';
import { navigatorStore } from '#base/context/navigator';
import { getRoom, roomStore, roomUserWebIdKey } from '#base/context/room';
import { systemStore } from '#base/context/system';
import { userStore } from '#base/context/user';

import { getLatencyPingMs } from '../system/latencyCommands';

/** The room the two flags below belong to - a new room is a new handler, with its flags as they start. */
let flagsRoom: IRoom | undefined = undefined;
/** The handler's `_-JH` (true: the mouse is shown). */
let mouseShown = true;
/** The handler's `_demonicTriggers`. */
let demonicTriggers = false;

const roomWithFlags = () => {
    const room = getRoom();

    if (room !== flagsRoom) {
        flagsRoom = room;
        mouseShown = true;
        demonicTriggers = false;
    }

    return room;
};

/**
 * `RoomEngine.setFpsCounterEnabled(true)`: the active room's canvas shows its fps counter from its
 * next sample, with the latest latency (`RoomEngine.update`'s `pingMs`; later answers update it).
 */
export const enableRoomFpsCounter = () => {
    const canvas = getRoom()?.canvas;

    if (!canvas) return;

    canvas.pingMs = getLatencyPingMs();
    canvas.fpsCounterEnabled = true;
};

/**
 * Flash `Mouse.hide()`: no cursor anywhere over the client. Pixi sets the canvas's own `cursor`
 * as the pointer moves over things, so the cursor is hidden by a rule that outranks it.
 */
let hiddenMouseStyle: HTMLStyleElement | undefined = undefined;

const setMouseHidden = (hidden: boolean) => {
    if (hidden) {
        if (hiddenMouseStyle) return;

        hiddenMouseStyle = document.createElement('style');
        hiddenMouseStyle.textContent = '* { cursor: none !important; }';

        document.head.appendChild(hiddenMouseStyle);
    } else {
        hiddenMouseStyle?.remove();
        hiddenMouseStyle = undefined;
    }
};

/**
 * `:hidemouse`: the mouse hidden, or shown again, and the room's tile cursor with it -
 * `RoomEngine.toggleTileCursorVisibility`, a `RoomObjectTileCursorUpdateMessage` that flips the
 * cursor logic's own hidden flag. Its source event id is Flash's empty one, which no mouse event
 * carries, so the logic never takes it for a move it has already handled.
 *
 * Flash also calls `setTileCursorState` (0 to hide, 1 to show), which hands the cursor a
 * `RoomObjectDataUpdateMessage`; `RoomTileCursorLogic` only reads tile cursor messages and drops
 * it, so it is not sent.
 */
export const toggleRoomMouseHidden = () => {
    const room = roomWithFlags();

    if (!room) return;

    setMouseHidden(mouseShown);

    room.getRoomObjectCursor()?.processUpdateMessage(new ObjectTileCursorUpdateMessage(undefined, 0, !mouseShown, NaN, true));

    mouseShown = !mouseShown;
};

/** `objectInitialized`'s `/[:\/\\*?"<>|%]/g`: what a file name may not hold. */
const FILE_NAME_INVALID = /[:/\\*?"<>|%]/g;

/** Build 145's `RoomEngine.unk_c454f8`: `YYYY-MM-DD HH-MM-SS.mmm`, the month from 1, each part zero padded. */
const screenShotDateStamp = (date: Date) => {
    const pad = (value: number, length: number = 2) => String(value).padStart(length, '0');

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`;
};

/** Which of the room's objects `:screenshot` draws; the others only size the picture. */
export type RoomScreenshotLayer = 'all' | 'me' | 'avatars' | 'noavatars';

/** Build 147's options for `RoomEngine.objectInitialized`, as `ChatInputWidgetHandler` reads them off the command. */
export type RoomScreenshotOptions = {
    /** `bgColor`: the ARGB ground, 0 (transparent) without `bg`. */
    backgroundColor: number;
    /** `unk_67c1ba` (build 147): the room view's colorizer, multiplied over the picture; white is none. */
    overlayColor: number;
    /** `unk_ec13df` (`view`): the canvas as it shows instead of the whole room. */
    view: boolean;
    /** `layer`: `all` without one of `me`, `avatars` or `noavatars`. */
    layer: RoomScreenshotLayer;
    /** `unk_812267`: `RoomSession.ownUserRoomId`. */
    ownUserRoomId: number;
    /** `unk_a9d7cf` (`nome`): the user's own avatar only sizes the picture. */
    noMe: boolean;
    /** `unk_d21889` (`noshadows`): the avatars' shadows only size it. */
    noShadows: boolean;
    /** `crop`: cut to the drawn pixels, the ground filled in after. */
    crop: boolean;
};

const SCREENSHOT_LAYERS: readonly string[] = [ 'me', 'avatars', 'noavatars' ];

/**
 * Build 147's `ChatInputWidgetHandler` for `:ss` / `:screenshot`: the words after the command,
 * lowercased, are its options - `bg` / `background` (the background toner's backdrop as the ground,
 * opaque: `RoomDesktop.roomBackgroundFill`), `view`, the first of `me` / `avatars` / `noavatars`,
 * `nome`, `noshadows`, `crop`. The room view's colorizer goes over the picture whatever the options
 * (`RoomDesktop.roomOverlayColor`).
 */
export const readRoomScreenshotOptions = (words: string[]): RoomScreenshotOptions => {
    const options = words.map(word => word.toLowerCase());
    const background = options.includes('bg') || options.includes('background');
    const { objectIdsByWebId, ownRoomIndex } = roomStore.getState();

    return {
        backgroundColor: background ? ((0xFF000000 | GetRoomBackgroundFill()) >>> 0) : 0,
        overlayColor: GetRoomOverlayColor(),
        view: options.includes('view'),
        layer: (options.find(option => SCREENSHOT_LAYERS.includes(option)) ?? 'all') as RoomScreenshotLayer,
        // The own avatar by the user's web id, as `useOwnRoomObjectId` finds it: the index alone can stay -1.
        ownUserRoomId: objectIdsByWebId[roomUserWebIdKey(RoomObjectUserType.User, userStore.getState().userId)] ?? ownRoomIndex,
        noMe: options.includes('nome'),
        noShadows: options.includes('noshadows'),
        crop: options.includes('crop'),
    };
};

/**
 * Build 147's static `RoomEngine.takeScreenShot`: the picture multiplied by `overlayColor`, channel by
 * channel, as `colorTransform` with those multipliers rounds it - its alpha kept. White leaves it as it is.
 */
const tintScreenshot = (image: HTMLCanvasElement, overlayColor: number): HTMLCanvasElement => {
    if ((overlayColor & 0xFFFFFF) === 0xFFFFFF) return image;

    const { width, height } = image;
    // Under WebGPU the extracted canvas has no 2D context to read: its pixels are read from a copy.
    const tinted = document.createElement('canvas');

    tinted.width = width;
    tinted.height = height;

    const context = tinted.getContext('2d', { willReadFrequently: true });

    if (!context) return image;

    context.drawImage(image, 0, 0);

    const pixels = context.getImageData(0, 0, width, height);
    const data = pixels.data;
    const red = ((overlayColor >> 16) & 0xFF) / 255;
    const green = ((overlayColor >> 8) & 0xFF) / 255;
    const blue = (overlayColor & 0xFF) / 255;

    for (let index = 0; index < data.length; index += 4) {
        data[index] = Math.round(data[index] * red);
        data[index + 1] = Math.round(data[index + 1] * green);
        data[index + 2] = Math.round(data[index + 2] * blue);
    }

    context.putImageData(pixels, 0, 0);

    return tinted;
};

/** Flash's `FileReference.save` asks where to save; a browser downloads it. */
const saveScreenshot = (image: HTMLCanvasElement, fileName: string) => image.toBlob((blob) => {
    if (!blob) return;

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = fileName;
    link.click();

    URL.revokeObjectURL(url);
}, 'image/png');

/**
 * `:screenshot` / `:ss` and build 147's `RoomEngine.objectInitialized`: the room canvas
 * (`takeScreenShot`) saved as `<room name> YYYY-MM-DD HH-MM-SS.mmm.png` - the room's name trimmed
 * and stripped of what a file name may not hold, `Habbo` without one.
 *
 * Each object answers the canvas how it goes in: the tile cursor and the selection arrow are left
 * out; a user, bot or rentable bot is drawn unless the layer is `noavatars`, anything else only
 * for `all` and `noavatars`; `me` draws the own avatar alone and `nome` everything else. What is
 * not drawn still sizes the picture. An avatar's typing bubble is left out, its shadow left undrawn
 * under `noshadows`, and a drawn avatar loses its hover glow or variable holder look. A furni loses
 * its own filters (the chooser's tint, the wired looks); anything else the chooser's tint, which
 * only furni carry here.
 *
 * With `crop` the canvas cuts the picture to what was drawn and lays it over the ground (build 147:
 * the canvas's `takeScreenShot`, not `RoomEngine`'s). The room view's colorizer is then multiplied
 * over it, ground and all, as the room shows it under a dimmer.
 */
export const createRoomScreenshot = (options: RoomScreenshotOptions) => {
    const canvas = getRoom()?.canvas;

    if (!canvas) return;

    const suffix = ` ${screenShotDateStamp(new Date())}.png`;
    const name = (navigatorStore.getState().enteredRoom?.info.name ?? '').trim().replace(FILE_NAME_INVALID, '') || 'Habbo';
    const { backgroundColor, overlayColor, view, layer, ownUserRoomId, noMe, noShadows, crop } = options;

    const texture = canvas.takeScreenShot(backgroundColor, view, (object): IRoomScreenShotObject => {
        const type = object.type;

        if ((type === Room.CURSOR_OBJECT_TYPE) || (type === Room.ARROW_OBJECT_TYPE)) return { visibility: 'hidden' };

        const isUser = RoomObjectUserTypeUtils.getAvatarRealTypeByName(type) === RoomObjectUserType.User;
        const isMe = isUser && (object.id === ownUserRoomId);

        let visible = isUser ? (layer !== 'noavatars') : ((layer === 'all') || (layer === 'noavatars'));

        if (layer === 'me') visible = isMe;
        else if (noMe && isMe) visible = false;

        const visualization = object.visualization;
        const avatar = (visualization instanceof AvatarVisualization) ? visualization : undefined;

        return {
            visibility: visible ? 'visible' : 'bounds',
            hiddenSprite: avatar?.typingBubbleSprite,
            boundsSprite: noShadows ? avatar?.shadowSprite : undefined,
            avatarFilters: visible ? avatar?.avatarLookFilters : undefined,
            filters: (visualization instanceof FurnitureVisualization) ? visualization.filters : undefined,
        };
    }, crop);

    if (!texture) return;

    const image = tintScreenshot(TextureUtils.generateCanvas(texture) as HTMLCanvasElement, overlayColor);

    texture.destroy(true);

    saveScreenshot(image, name + suffix);
};

/**
 * `:demonictriggers`' `ColorMatrixFilter([-1,0,0,0,255, 0,-1,0,0,255, 0,0,-1,0,255, 0,0,0,1,0])`,
 * the colours inverted - with the offsets brought from Flash's 0-255 to Pixi's 0-1.
 */
let invertFilters: Filter[] | undefined = undefined;

const getInvertFilters = () => {
    if (!invertFilters) {
        const filter = new ColorMatrixFilter({ resolution: 'inherit' });

        filter.matrix = [ -1, 0, 0, 0, 1, 0, -1, 0, 0, 1, 0, 0, -1, 0, 1, 0, 0, 0, 1, 0 ];

        invertFilters = [ filter ];
    }

    return invertFilters;
};

/**
 * `:demonictriggers`: every sprite of every wired trigger in the room (a floor furni whose class
 * starts `wf_trg_`) but its additive ones inverted, or - the second time - its filters cleared.
 * Like Flash it sets the sprites' filters directly, once: a trigger placed afterwards is not
 * inverted, and a trigger's own visualization puts its filters back whenever it redraws its
 * sprites (a state change, a zoom).
 */
export const toggleDemonicTriggers = () => {
    const room = roomWithFlags();

    if (!room) return;

    demonicTriggers = !demonicTriggers;

    const filters = demonicTriggers ? getInvertFilters() : [];
    const { floorItems } = systemStore.getState();

    for (const object of room.getRoomObjectsForCategory(RoomObjectCategoryEnum.Floor)) {
        const typeId = object.model.getValue<number>(RoomObjectVariableEnum.FurnitureTypeId) ?? 0;

        if (floorItems[typeId]?.className.indexOf('wf_trg_') !== 0) continue;

        const visualization = object.visualization as IRoomObjectSpriteVisualization | undefined;

        if (!visualization?.sprites) continue;

        for (const sprite of visualization.sprites) {
            if (sprite.blendMode !== 'add') sprite.filters = filters;
        }
    }
};
