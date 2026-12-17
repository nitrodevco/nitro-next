/**
 * The room's cinematic camera as the client has it: `RoomDesktop` of build 140 makes one with each
 * room and hands it the messages and the frame. Here `RoomCanvas` attaches one to the room's canvas,
 * the packet handler brings it the operations - those that arrive before the canvas is there wait for
 * it - and the widgets read the one that has something to show. Its frame listeners are only there
 * meanwhile.
 */
import { IRoom, RoomObjectCategoryEnum, RoomObjectUserType, RoomObjectVariableEnum, RoomRenderedEvent } from '@nitrodevco/nitro-api';
import type { IWiredCinematicOperation, WiredCinematicMessageType } from '@nitrodevco/nitro-packets';
import { GetTicker } from '@nitrodevco/nitro-renderer';
import { Ticker, UPDATE_PRIORITY } from 'pixi.js';
import { useSyncExternalStore } from 'react';

import type { Send } from '#base/context/communication';
import { getRoom, roomStore } from '#base/context/room';
import { systemStore } from '#base/context/system';
import { readTemplateSource } from '#base/theme';
import { getFurnitureData } from '#base/utils';

import { CinematicCamera } from './CinematicCamera';
import { createCinematicRoomLayers } from './CinematicRoomLayers';
import type { CinematicSpeaker } from './CinematicSpeech';
import { CinematicSpeechMeasure, layoutCinematicSpeech } from './cinematicSpeechLayout';
import { CINEMATIC_SPEECH_TEMPLATE, createCinematicSpeechMeasure } from './cinematicSpeechText';

/** Ahead of the room engine's `UPDATE_PRIORITY.HIGH` tick, as the user's own zoom is (`useRoomZoom`). */
const STEP_PRIORITY = UPDATE_PRIORITY.HIGH + 1;

let attached: CinematicCamera | undefined = undefined;
let shown: CinematicCamera | undefined = undefined;
let waiting: { roomId: number; operations: IWiredCinematicOperation[] } | undefined = undefined;
let measure: CinematicSpeechMeasure | undefined = undefined;
let measureRequested = false;
const listeners = new Set<() => void>();

const setShown = (camera: CinematicCamera | undefined) => {
    if (shown === camera) return;

    shown = camera;

    for (const listener of listeners) listener();
};

/** The template the speeches are set in, asked for with the first of them; they wait for it. */
const getMeasure = () => {
    if (!measure && !measureRequested) {
        measureRequested = true;

        void readTemplateSource(CINEMATIC_SPEECH_TEMPLATE).then((template) => {
            measure = template && createCinematicSpeechMeasure(template);
        }).finally(() => {
            measureRequested = false;
        });
    }

    return measure;
};

/** Who speaks, by the user's name or the furni's, as `UnknownClass_bb7890.begin` finds them. */
const speakerOf = (room: IRoom, category: RoomObjectCategoryEnum, objectId: number): CinematicSpeaker | undefined => {
    if (category === RoomObjectCategoryEnum.Unit) {
        const user = roomStore.getState().usersByRoomObjectId[objectId];

        return user && { kind: (user.userType === RoomObjectUserType.Pet) ? 'pet' : 'avatar', name: user.name, figure: user.figure };
    }

    const object = room.getRoomObject(objectId, category);

    if (!object) return undefined;

    const typeId = object.model.getValue<number>(RoomObjectVariableEnum.FurnitureTypeId);

    return { kind: 'furni', name: getFurnitureData(systemStore.getState(), typeId, category === RoomObjectCategoryEnum.Wall)?.localizedName ?? object.type };
};

/** The packet's operations, for the room the user is in; those of another are dropped. */
export const receiveCinematicOperations = ({ roomId, operations }: WiredCinematicMessageType): void => {
    if (getRoom()?.roomId !== roomId) return;

    if (attached) {
        for (const operation of operations) attached.apply(operation);

        return;
    }

    if (waiting?.roomId !== roomId) waiting = { roomId, operations: [] };

    waiting.operations.push(...operations);
};

/** Gives a room whose canvas is up its cinematic camera. */
export const attachCinematicCamera = (room: IRoom, send: Send): { resize: () => void; detach: () => void } => {
    let frameTime = 0;

    const step = (ticker: Ticker) => {
        frameTime = ticker.deltaMS;
        camera.step(frameTime);
    };
    const present = () => {
        camera.present(frameTime);
        frameTime = 0;
    };

    const camera = new CinematicCamera(room, {
        send,
        setState: state => roomStore.getState().setCinematicState(state),
        resetCamera: () => roomStore.getState().resetRoomCamera(),
        createLayers: () => createCinematicRoomLayers(room),
        speakerOf: (category, objectId) => speakerOf(room, category, objectId),
        layoutOf: (content, areaWidth, areaHeight) => {
            const measure = getMeasure();

            return measure && layoutCinematicSpeech(content, areaWidth, areaHeight, measure);
        },
        setActive: (active) => {
            if (active) {
                GetTicker().add(step, undefined, STEP_PRIORITY);
                room.eventDispatcher.addEventListener(RoomRenderedEvent.ROOM_RENDERED, present);
            } else {
                GetTicker().remove(step);
                room.eventDispatcher.removeEventListener(RoomRenderedEvent.ROOM_RENDERED, present);
            }

            setShown(active ? camera : undefined);
        },
    });

    attached = camera;

    const early = waiting;

    waiting = undefined;

    if (early?.roomId === room.roomId) {
        for (const operation of early.operations) camera.apply(operation);
    }

    return {
        resize: () => camera.resize(),
        detach: () => {
            camera.dispose();

            if (attached === camera) attached = undefined;
        },
    };
};

const subscribe = (listener: () => void) => {
    listeners.add(listener);

    return () => listeners.delete(listener);
};

/** The cinematic camera while it has something to show. */
export const useShownCinematicCamera = (): CinematicCamera | undefined => useSyncExternalStore(subscribe, () => shown);
