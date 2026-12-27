/**
 * The room side of the `:showstats`, `:hidemouse`, `:screenshot` / `:ss` and `:demonictriggers` chat
 * commands. The flags `:hidemouse` and `:demonictriggers` toggle start over in every room, as in
 * Flash.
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

/** The room the two flags below belong to; a new room starts them over. */
let flagsRoom: IRoom | undefined = undefined;
let mouseShown = true;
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

/** The active room's canvas shows its fps counter from its next sample, with the latest latency. */
export const enableRoomFpsCounter = () => {
    const canvas = getRoom()?.canvas;

    if (!canvas) return;

    canvas.pingMs = getLatencyPingMs();
    canvas.fpsCounterEnabled = true;
};

/**
 * Pixi sets the canvas's own `cursor` as the pointer moves over things, so the cursor is hidden by a
 * rule that outranks it.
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
 * Hides the mouse and the room's tile cursor, or shows them again. The message's source event id is
 * empty, which no mouse event carries, so the cursor logic never takes it for a move it has already
 * handled.
 *
 * Flash also calls `setTileCursorState`, but `RoomTileCursorLogic` drops that message, so it is not
 * sent.
 */
export const toggleRoomMouseHidden = () => {
    const room = roomWithFlags();

    if (!room) return;

    setMouseHidden(mouseShown);

    room.getRoomObjectCursor()?.processUpdateMessage(new ObjectTileCursorUpdateMessage(undefined, 0, !mouseShown, NaN, true));

    mouseShown = !mouseShown;
};

/** What a file name may not hold. */
const FILE_NAME_INVALID = /[:/\\*?"<>|%]/g;

/** `YYYY-MM-DD HH-MM-SS.mmm`, the month from 1, each part zero padded. */
const screenShotDateStamp = (date: Date) => {
    const pad = (value: number, length: number = 2) => String(value).padStart(length, '0');

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`;
};

export type RoomScreenshotLayer = 'all' | 'me' | 'avatars' | 'noavatars';

export type RoomScreenshotOptions = {
    /** The ARGB ground, 0 (transparent) without `bg`. */
    backgroundColor: number;
    /** The room view's colorizer, multiplied over the picture; white is none. */
    overlayColor: number;
    /** The canvas as it shows instead of the whole room (`view`). */
    view: boolean;
    /** `all` without one of `me`, `avatars` or `noavatars`. */
    layer: RoomScreenshotLayer;
    ownUserRoomId: number;
    /** `nome`: the user's own avatar only sizes the picture. */
    noMe: boolean;
    /** `noshadows`: the avatars' shadows only size it. */
    noShadows: boolean;
    /** `crop`: cut to the drawn pixels, the ground filled in after. */
    crop: boolean;
};

const SCREENSHOT_LAYERS: readonly string[] = [ 'me', 'avatars', 'noavatars' ];

/**
 * Reads the words after the command, lowercased: `bg` / `background` (the background toner's
 * backdrop as the ground, opaque), `view`, the first of `me` / `avatars` / `noavatars`, `nome`,
 * `noshadows`, `crop`. The room view's colorizer goes over the picture whatever the options.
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
        // Found by the user's web id, as the index alone can stay -1.
        ownUserRoomId: objectIdsByWebId[roomUserWebIdKey(RoomObjectUserType.User, userStore.getState().userId)] ?? ownRoomIndex,
        noMe: options.includes('nome'),
        noShadows: options.includes('noshadows'),
        crop: options.includes('crop'),
    };
};

/**
 * Multiplies the picture by `overlayColor` channel by channel, keeping its alpha. White leaves it as
 * it is.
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

/** Flash asks where to save; a browser downloads it. */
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
 * Saves the room canvas as `<room name> YYYY-MM-DD HH-MM-SS.mmm.png`, the name trimmed and stripped
 * of what a file name may not hold, `Habbo` without one.
 *
 * The tile cursor and the selection arrow are left out. A user, bot or rentable bot is drawn unless
 * the layer is `noavatars`, anything else only for `all` and `noavatars`; `me` draws the own avatar
 * alone and `nome` everything else. What is not drawn still sizes the picture. An avatar's typing
 * bubble is left out, its shadow left undrawn under `noshadows`, and a drawn avatar loses its hover
 * glow or variable holder look. A furni loses its own filters (the chooser's tint, the wired looks).
 *
 * With `crop` the picture is cut to what was drawn and laid over the ground. The room view's
 * colorizer is then multiplied over it, ground and all, as the room shows it under a dimmer.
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

/** Inverts the colours; Flash's 0-255 offsets are 0-1 in Pixi. */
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
 * Inverts every sprite but the additive ones of every wired trigger (a floor furni whose class
 * starts `wf_trg_`), or the second time clears their filters. As in Flash the filters are set
 * directly, once: a trigger placed afterwards is not inverted, and a trigger's own visualization
 * puts its filters back whenever it redraws its sprites (a state change, a zoom).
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
