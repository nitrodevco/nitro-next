/**
 * Build 140's wired cinematic camera (`UnknownClass_0e5e59`, which `RoomDesktop` keeps one of): it
 * runs the operations wired sends - taking the room's camera and giving it back, moving it, following
 * an object, zooming and shaking it, the effects and the darkness over the room, and what the room's
 * objects say - and remembers the room's own zoom to bring it back to.
 *
 * `step` moves the camera ahead of the room's draw and `present` shows the rest after it, both only
 * while there is something to run: the host is told when that starts and ends. What the rest of the
 * client gives up meanwhile goes through `setState` into the room store.
 */
import { IRoom, RoomEngineEvent, RoomEngineObjectEvent, RoomObjectCategoryEnum, Vector3d } from '@nitrodevco/nitro-api';
import { IWiredCinematicOperation, SkipWiredCinematicComposer, WIRED_CINEMATIC_CLOSE_SPEECH, WIRED_CINEMATIC_CONTROL, WIRED_CINEMATIC_DARKNESS, WIRED_CINEMATIC_FOLLOW, WIRED_CINEMATIC_FX, WIRED_CINEMATIC_MOVE, WIRED_CINEMATIC_SHAKE, WIRED_CINEMATIC_SPEECH, WIRED_CINEMATIC_STOP, WIRED_CINEMATIC_ZOOM } from '@nitrodevco/nitro-packets';

import type { RoomCinematicState } from '#base/context/room';

import { CINEMATIC_DARKNESS_ON, CINEMATIC_LIGHT_OBJECT, CinematicDarkness, cinematicDarknessTime, cinematicLightAt, createCinematicDarkness, fadeCinematicDarkness, isObjectShapedLight, setCinematicDarkness } from './cinematicDarkness';
import { advanceCinematicEffects, cinematicBlurOf, CinematicEffect, clearCinematicEffects, startCinematicEffect } from './cinematicEffects';
import { cinematicFigureBounds, CinematicRect, isEmptyRect } from './cinematicGeometry';
import { cinematicFlag, cinematicNumber } from './cinematicOperation';
import { CinematicSpeech, CinematicSpeechHost } from './CinematicSpeech';
import { CINEMATIC_EASINGS } from './cinematicTween';

/** `unk_c8a7bf`: how long the bars take to come in or go, in ms. */
const BARS_TIME = 350;
/** The bars' height, of the view's. */
const BAR_RATIO = 0.12;
/** `unk_00ac85` and `unk_3f3fc3`: how fast a followed object is caught up with - a share per second, and at least this many pixels. */
const FOLLOW_RATE = 6;
const FOLLOW_SPEED = 60;
/** A move takes at least this long, in ms. */
const MINIMUM_MOVE_TIME = 100;
/** `unk_ef6b6a`: the indicator's frames and how long each shows, in ms. */
const INDICATOR_FRAMES = 8;
const INDICATOR_FRAME_TIME = 150;
/** The speeches keep this far from the view's edges and the bars. */
const SPEECH_MARGIN = 12;

const LIT_CATEGORIES = [ RoomObjectCategoryEnum.Floor, RoomObjectCategoryEnum.Wall, RoomObjectCategoryEnum.Unit ];

const NO_CONTROL: RoomCinematicState = { cinematicControlled: false, cinematicRunning: false, cinematicRoomSpeechVisible: false, cinematicChatAllowed: false, cinematicSkipAllowed: false };

/** The darkness as it is drawn this frame; without a light everything is dark. */
export interface CinematicDarknessFrame {
    opacity: number;
    light?: { x: number; y: number; radiusX: number; radiusY: number; innerRatio: number };
    /** How light each lit object is, by instance id, for a light that shows whole objects. */
    levels?: ReadonlyMap<number, number>;
}

/** What is drawn on the room itself, under the UI. */
export interface CinematicLayers {
    render: (blur: number, darkness: CinematicDarknessFrame | undefined) => void;
    dispose: () => void;
}

/** What the bars, the indicator and the skip button show; the same object until one of it changes. */
export interface CinematicFrame {
    /** 0 to 1: how far the bars are in. */
    progress: number;
    indicatorFrame: number;
    speeches: readonly CinematicSpeech[];
}

export interface CinematicCameraHost extends Omit<CinematicSpeechHost, 'room'> {
    setState: (state: RoomCinematicState) => void;
    /** `RoomCamera.reset`, as the camera is the user's own again. */
    resetCamera: () => void;
    createLayers: () => CinematicLayers;
    /** There is something to run every frame, or no longer. */
    setActive: (active: boolean) => void;
}

interface CameraMove {
    from: { x: number; y: number };
    target: Vector3d;
    objectCategory: RoomObjectCategoryEnum;
    objectId: number;
    /** The centre of the object moved to around its location, in tile pixels, once it has been seen. */
    center: { x: number; y: number } | undefined;
    elapsed: number;
    duration: number;
    easing: (progress: number) => number;
}

export class CinematicCamera {
    private readonly _listeners: Set<() => void> = new Set();
    private readonly _renderers: Set<() => void> = new Set();
    private readonly _speeches: CinematicSpeech[] = [];
    private readonly _effects: CinematicEffect[] = [];
    private _layers: CinematicLayers | undefined = undefined;
    private _darkness: CinematicDarkness | undefined = undefined;
    private _active: boolean = false;
    private _disposed: boolean = false;

    private _running: boolean = false;
    private _returning: boolean = false;
    private _zoomAllowed: boolean = false;
    private _savedScale: number = 1;
    private _savedGeometryScale: number = 1;

    private _zoom: { from: number; to: number; elapsed: number; duration: number } | undefined = undefined;
    private _move: CameraMove | undefined = undefined;
    private _follow: { category: RoomObjectCategoryEnum; objectId: number } | undefined = undefined;
    private _shake: { elapsed: number; duration: number; strength: number } | undefined = undefined;
    private _progress: number = 0;
    private _indicatorTime: number = 0;
    private _width: number;
    private _height: number;
    private _frame: CinematicFrame = { progress: 0, indicatorFrame: 0, speeches: [] };

    /** The room's canvas has to be there: what arrives before it is the caller's to keep. */
    constructor(private readonly _room: IRoom, private readonly _host: CinematicCameraHost) {
        this._width = _room.canvas?.width ?? 0;
        this._height = _room.canvas?.height ?? 0;

        _room.eventDispatcher.addEventListener<RoomEngineObjectEvent>(RoomEngineObjectEvent.REMOVED, this.onObjectRemoved);
        _room.eventDispatcher.addEventListener<RoomEngineEvent>(RoomEngineEvent.CINEMATIC_CAMERA_MANUAL_ZOOM, this.onManualZoom);
    }

    /** `dispose`: everything is given back, the zoom at once. */
    public dispose(): void {
        if (this._disposed) return;

        const canvas = this._room.canvas;

        this._room.eventDispatcher.removeEventListener(RoomEngineObjectEvent.REMOVED, this.onObjectRemoved);
        this._room.eventDispatcher.removeEventListener(RoomEngineEvent.CINEMATIC_CAMERA_MANUAL_ZOOM, this.onManualZoom);

        // A room that is being left took its canvas with it.
        if (canvas) {
            canvas.setTemporaryOffset(0, 0);

            if (this._running || this._returning) this.restoreScale();

            this._room.setCinematicControl(false);
        }

        this._running = false;
        this._returning = false;
        this._speeches.length = 0;
        this._effects.length = 0;
        this._darkness = undefined;
        this._layers?.dispose();
        this._layers = undefined;
        this._host.setState(NO_CONTROL);
        this.setActive(false);
        this._disposed = true;
    }

    public get effects(): readonly CinematicEffect[] {
        return this._effects;
    }

    public readonly getFrame = (): CinematicFrame => this._frame;

    /** Hears every change of `getFrame`. */
    public readonly subscribe = (listener: () => void): (() => void) => {
        this._listeners.add(listener);

        return () => this._listeners.delete(listener);
    };

    /** Runs after every frame that was shown: for what is drawn straight from `effects` and the speeches' positions. */
    public readonly addRenderer = (renderer: () => void): (() => void) => {
        this._renderers.add(renderer);

        return () => this._renderers.delete(renderer);
    };

    public readonly skip = (): void => {
        if (this._running) this._host.send(new SkipWiredCinematicComposer());
    };

    /** `unk_c40f14`. */
    public apply(operation: IWiredCinematicOperation): void {
        const { canvas } = this._room;
        const { actionCode } = operation;

        if (this._disposed || !canvas) return;

        // Without the camera only taking it, giving it back, the effects and the darkness do anything.
        if (!this._running && (actionCode !== WIRED_CINEMATIC_CONTROL) && (actionCode !== WIRED_CINEMATIC_STOP) && (actionCode !== WIRED_CINEMATIC_FX) && (actionCode !== WIRED_CINEMATIC_DARKNESS)) return;

        canvas.setTemporaryOffset(0, 0);

        switch (actionCode) {
            case WIRED_CINEMATIC_CONTROL:
                this.take(operation);
                break;
            case WIRED_CINEMATIC_STOP:
                this.release(operation);
                break;
            case WIRED_CINEMATIC_SHAKE:
                this._shake = { elapsed: 0, duration: cinematicNumber(operation, 0), strength: cinematicNumber(operation, 1) };
                break;
            case WIRED_CINEMATIC_MOVE:
                this._follow = undefined;
                this._move = {
                    from: this.getViewPoint(),
                    target: new Vector3d(cinematicNumber(operation, 2) / 1000, cinematicNumber(operation, 3) / 1000, cinematicNumber(operation, 4) / 1000),
                    objectCategory: cinematicNumber(operation, 5),
                    objectId: cinematicNumber(operation, 6),
                    center: undefined,
                    elapsed: 0,
                    duration: Math.max(MINIMUM_MOVE_TIME, cinematicNumber(operation, 0)),
                    easing: CINEMATIC_EASINGS[cinematicNumber(operation, 1)] ?? CINEMATIC_EASINGS[0],
                };
                break;
            case WIRED_CINEMATIC_FOLLOW:
                this._move = undefined;
                this._follow = { category: cinematicNumber(operation, 0), objectId: cinematicNumber(operation, 1) };
                break;
            case WIRED_CINEMATIC_ZOOM:
                this.zoomTo(cinematicNumber(operation, 1) / 100, cinematicNumber(operation, 0));
                break;
            case WIRED_CINEMATIC_FX:
                startCinematicEffect(this._effects, this._running, cinematicNumber(operation, 0), cinematicNumber(operation, 1), cinematicNumber(operation, 2) / 100, cinematicFlag(operation, 3));
                break;
            case WIRED_CINEMATIC_DARKNESS:
                this.setDarkness(operation);
                break;
            case WIRED_CINEMATIC_SPEECH:
            case WIRED_CINEMATIC_CLOSE_SPEECH:
                this.setSpeech(operation);
                break;
        }

        this.setActive(this.hasWork);
        this.step(0);
        this.present(0);
    }

    /** `unk_f80658`: the canvas was given a new size, which the camera stays on the middle of. */
    public resize(): void {
        const { canvas } = this._room;

        if (!canvas) return;

        if (this._running) {
            const scale = this.signedScale;

            canvas.setTemporaryOffset(0, 0);
            this.setOffset(canvas.screenOffsetX + ((1 - scale) * (canvas.width - this._width) / 2), canvas.screenOffsetY + ((1 - scale) * (canvas.height - this._height) / 2));
        }

        this._width = canvas.width;
        this._height = canvas.height;
        this.step(0);
        this.present(0);
    }

    /** `update` as far as the camera goes: ahead of the room's draw, so that it is drawn where the camera is. */
    public step(time: number): void {
        const { canvas } = this._room;

        if (!this._active || !canvas) return;

        canvas.setTemporaryOffset(0, 0);

        this.stepZoom(time);
        this.stepMove(time);
        this.stepFollow(time);

        const offset = { x: 0, y: 0 };

        if (this._shake) {
            this._shake.elapsed += time;

            const { elapsed, duration, strength } = this._shake;
            const left = (duration > 0) ? Math.max(0, 1 - (elapsed / duration)) : 0;

            offset.x += Math.sin(elapsed * 0.113) * strength * canvas.scale * left;
            offset.y += Math.sin((elapsed * 0.157) + 1.3) * strength * canvas.scale * left;

            if (left === 0) this._shake = undefined;
        }

        advanceCinematicEffects(this._effects, time, this._running, canvas.scale, offset);

        if (this._darkness) {
            this._darkness.transition.advance(time);

            if (this._darkness.transition.isComplete && (this._darkness.opacity === 0)) this._darkness = undefined;
        }

        // The camera rests between pixels; the room is drawn on whole ones.
        if (this._running || this._returning) {
            offset.x = Math.round(canvas.screenOffsetX + offset.x) - canvas.screenOffsetX;
            offset.y = Math.round(canvas.screenOffsetY + offset.y) - canvas.screenOffsetY;
        }

        canvas.setTemporaryOffset(offset.x, offset.y);

        const change = time / BARS_TIME;

        this._progress = this._running ? Math.min(1, this._progress + change) : Math.max(0, this._progress - change);
        this._indicatorTime = (this._progress > 0) ? ((this._indicatorTime + time) % (INDICATOR_FRAMES * INDICATOR_FRAME_TIME)) : 0;
    }

    /** `update` as far as what is shown goes: after the room's draw, where its objects then are. */
    public present(time: number): void {
        const { canvas } = this._room;

        if (!this._active || !canvas) return;

        const blur = cinematicBlurOf(this._effects);
        const darkness = this.getDarknessFrame();

        if (blur || darkness || this._layers) {
            this._layers ??= this._host.createLayers();
            this._layers.render(blur, darkness);
        }

        const bar = Math.round(canvas.height * BAR_RATIO * this._progress);
        const area: CinematicRect = {
            x: SPEECH_MARGIN,
            y: bar + SPEECH_MARGIN,
            width: Math.max(1, canvas.width - (SPEECH_MARGIN * 2)),
            height: Math.max(1, canvas.height - (bar * 2) - (SPEECH_MARGIN * 2)),
        };
        const taken: CinematicRect[] = [];

        for (let i = this._speeches.length - 1; i >= 0; i--) {
            this._speeches[i].update(time, area, taken);

            if (this._speeches[i].complete) this._speeches.splice(i, 1);
        }

        this.updateFrame();

        for (const renderer of this._renderers) renderer();

        if (!this.hasWork) {
            this._layers?.dispose();
            this._layers = undefined;
            this.setActive(false);
        }
    }

    /** Something is left to run; `update` returns at once otherwise. */
    private get hasWork(): boolean {
        return this._running || this._returning || !!this._zoom || !!this._shake || (this._progress > 0) || !!this._darkness || (this._effects.length > 0) || (this._speeches.length > 0);
    }

    private setActive(active: boolean): void {
        if (this._active === active) return;

        this._active = active;
        this._host.setActive(active);
    }

    private updateFrame(): void {
        const indicatorFrame = Math.trunc(this._indicatorTime / INDICATOR_FRAME_TIME);
        const { progress, indicatorFrame: shownFrame, speeches } = this._frame;
        const speechesChanged = (speeches.length !== this._speeches.length) || speeches.some((speech, index) => speech !== this._speeches[index]);

        if ((progress === this._progress) && (shownFrame === indicatorFrame) && !speechesChanged) return;

        this._frame = { progress: this._progress, indicatorFrame, speeches: speechesChanged ? [ ...this._speeches ] : speeches };

        for (const listener of this._listeners) listener();
    }

    private take(operation: IWiredCinematicOperation): void {
        const { canvas } = this._room;

        if (!canvas) return;

        if (!this._running && !this._returning) {
            this._savedScale = canvas.scale;
            this._savedGeometryScale = canvas.geometry.scale;
        }

        this._running = true;
        this._returning = false;
        this._zoomAllowed = cinematicFlag(operation, 2);
        this._room.setCinematicControl(true, cinematicFlag(operation, 0), this._zoomAllowed, cinematicFlag(operation, 8), cinematicFlag(operation, 9));
        this.zoomTo(cinematicNumber(operation, 3) / 100, cinematicNumber(operation, 4));

        const roomSpeechVisible = cinematicFlag(operation, 7);

        this._host.setState({
            cinematicControlled: true,
            cinematicRunning: true,
            cinematicRoomSpeechVisible: roomSpeechVisible,
            cinematicChatAllowed: roomSpeechVisible && cinematicFlag(operation, 1),
            cinematicSkipAllowed: cinematicFlag(operation, 6),
        });
    }

    private release(operation: IWiredCinematicOperation): void {
        const { canvas } = this._room;

        for (const speech of this._speeches) speech.close();

        if (cinematicFlag(operation, 1)) {
            clearCinematicEffects(this._effects);

            if (this._darkness) fadeCinematicDarkness(this._darkness, 0);
        }

        if (!this._running || !canvas) return;

        this._running = false;
        this._move = undefined;
        this._follow = undefined;
        this._shake = undefined;
        this._returning = true;
        // The user has everything back while the zoom returns, but the camera itself.
        this._room.setCinematicControl(true, true, true, true, true);
        this._host.setState({ ...NO_CONTROL, cinematicControlled: true });
        this.zoomTo(this._savedScale * this._savedGeometryScale / canvas.geometry.scale, cinematicNumber(operation, 0));

        if (!this._zoom) this.finishReturn();
    }

    private setDarkness(operation: IWiredCinematicOperation): void {
        const { canvas } = this._room;

        if (!canvas) return;

        if (cinematicNumber(operation, 0) !== CINEMATIC_DARKNESS_ON) {
            if (this._darkness) fadeCinematicDarkness(this._darkness, 0, cinematicDarknessTime(cinematicNumber(operation, 5)));

            return;
        }

        this._darkness ??= createCinematicDarkness();

        setCinematicDarkness(this._darkness, {
            opacity: cinematicNumber(operation, 1) / 100,
            radius: cinematicNumber(operation, 2),
            shape: cinematicNumber(operation, 3),
            softness: cinematicNumber(operation, 4),
            speed: cinematicNumber(operation, 5),
            targetCategory: cinematicNumber(operation, 6),
            targetId: cinematicNumber(operation, 7),
        }, () => this.getLightCenter(), canvas.geometry.scale * this.signedScale);
    }

    private setSpeech(operation: IWiredCinematicOperation): void {
        const closes = operation.actionCode === WIRED_CINEMATIC_CLOSE_SPEECH;
        const speech = this._speeches.find(speech => speech.matches(cinematicNumber(operation, 0), cinematicNumber(operation, 1)));

        if (!speech) {
            if (!closes) this._speeches.push(new CinematicSpeech({ ...this._host, room: this._room }, operation));
        } else if (closes) {
            speech.close();
        } else {
            speech.replace(operation);
        }
    }

    /** `unk_01d7db`: zooms in `duration` ms, or at once, ending the zoom the user's own buttons run. */
    private zoomTo(scale: number, duration: number): void {
        this._room.dispatchEvent(new RoomEngineEvent(RoomEngineEvent.CINEMATIC_CAMERA_ZOOM, this._room.roomId));

        if (duration > 0) {
            this._zoom = { from: this._room.canvas?.scale ?? 1, to: scale, elapsed: 0, duration };
        } else {
            this._zoom = undefined;
            this.setScale(scale);
        }
    }

    private stepZoom(time: number): void {
        const zoom = this._zoom;

        if (!zoom) return;

        zoom.elapsed += time;

        const progress = Math.min(1, zoom.elapsed / zoom.duration);

        this.setScale(Math.exp(Math.log(zoom.from) + ((Math.log(zoom.to) - Math.log(zoom.from)) * progress)));

        if (progress < 1) return;

        this._zoom = undefined;

        if (this._returning) this.finishReturn();
    }

    private stepMove(time: number): void {
        const { canvas } = this._room;
        const move = this._move;

        if (!canvas || !move || !this._running) return;

        move.elapsed += time;

        const progress = Math.min(1, move.elapsed / move.duration);
        const point = canvas.geometry.getScreenPoint(move.target);
        const geometryScale = canvas.geometry.scale;

        if (point) {
            if (!move.center) {
                const center = this.getObjectCenter(move.objectId, move.objectCategory);

                if (center) move.center = { x: center.x / geometryScale, y: center.y / geometryScale };
            }

            const x = point.x + ((move.center?.x ?? 0) * geometryScale);
            const y = point.y + ((move.center?.y ?? 0) * geometryScale);
            const eased = move.easing(progress);

            this.setViewPoint(move.from.x + ((x - move.from.x) * eased), move.from.y + ((y - move.from.y) * eased));
        }

        if (progress === 1) this._move = undefined;
    }

    private stepFollow(time: number): void {
        const { canvas } = this._room;

        if (!canvas || !this._follow || !this._running || (this._follow.objectId < 0) || (time <= 0)) return;

        const location = this._room.getRoomObjectScreenLocation(this._follow.objectId, this._follow.category);

        if (!location) {
            this._follow = undefined;

            return;
        }

        const center = this.getObjectCenter(this._follow.objectId, this._follow.category, true);
        const x = (canvas.width / 2) - location.x - ((center?.x ?? 0) * this.signedScale);
        const y = (canvas.height / 2) - location.y - ((center?.y ?? 0) * this.signedScale);

        if ((x === 0) && (y === 0)) return;

        const share = Math.min(1, Math.max(1 - Math.exp(-FOLLOW_RATE * time / 1000), FOLLOW_SPEED * time / 1000 / Math.hypot(x, y)));

        this.setOffset(canvas.screenOffsetX + (x * share), canvas.screenOffsetY + (y * share));
    }

    private getDarknessFrame(): CinematicDarknessFrame | undefined {
        const darkness = this._darkness;

        if (!darkness || (darkness.opacity === 0)) return undefined;

        const center = this.getLightCenter();

        if (!center) return { opacity: darkness.opacity };

        // `unk_78fe1c`: a tile's half width on screen.
        const radiusX = darkness.radius * (this._room.canvas?.geometry.scale ?? 0) * Math.SQRT1_2 * (this._room.canvas?.scale ?? 1);
        const radiusY = radiusX * darkness.verticalScale;

        return {
            opacity: darkness.opacity,
            light: { x: center.x, y: center.y, radiusX, radiusY, innerRatio: darkness.innerRatio },
            levels: isObjectShapedLight(darkness) ? this.getLightLevels(darkness, center, radiusX, radiusY) : undefined,
        };
    }

    /** `unk_447747`: the objects lit whole - the target, or everything the light reaches, as light as it falls where it stands. */
    private getLightLevels(darkness: CinematicDarkness, center: { x: number; y: number }, radiusX: number, radiusY: number): ReadonlyMap<number, number> {
        const levels = new Map<number, number>();

        if (darkness.shape === CINEMATIC_LIGHT_OBJECT) {
            const object = this._room.getRoomObject(darkness.targetId, darkness.targetCategory);

            if (object) levels.set(object.instanceId, 1);

            return levels;
        }

        for (const category of LIT_CATEGORIES) {
            for (const object of this._room.getRoomObjectsForCategory(category)) {
                const location = this._room.getRoomObjectScreenLocation(object.id, category);
                const level = location ? cinematicLightAt(darkness, Math.hypot((location.x - center.x) / radiusX, (location.y - center.y) / radiusY)) : 0;

                if (level > 0) levels.set(object.instanceId, level);
            }
        }

        return levels;
    }

    /** `unk_e04032`: the light's centre on screen; a flat light lies at its object's feet, a round one around its middle. */
    private getLightCenter(): { x: number; y: number } | undefined {
        const { canvas } = this._room;
        const darkness = this._darkness;

        if (!canvas || !darkness || (darkness.targetId < 0)) return undefined;

        const location = this._room.getRoomObjectScreenLocation(darkness.targetId, darkness.targetCategory);

        if (!location) return undefined;

        const center = this.getObjectCenter(darkness.targetId, darkness.targetCategory);
        const centerScale = ((darkness.verticalScale * 2) - 1) * this.signedScale;
        const unit = canvas.geometry.scale * this.signedScale;

        return {
            x: location.x + ((center?.x ?? 0) * centerScale) + (darkness.centerOffsetX * unit),
            y: location.y + ((center?.y ?? 0) * centerScale) + (darkness.centerOffsetY * unit),
        };
    }

    /** `unk_7e568c`: the middle of an object around its screen location, at canvas scale 1. */
    private getObjectCenter(objectId: number, category: RoomObjectCategoryEnum, figure: boolean = false): { x: number; y: number } | undefined {
        const visualization = this._room.getRoomObject(objectId, category)?.visualization;

        if (!visualization) return undefined;

        const bounds = figure ? cinematicFigureBounds(visualization) : visualization.getBoundingRectangle();

        return isEmptyRect(bounds) ? undefined : { x: bounds.x + (bounds.width / 2), y: bounds.y + (bounds.height / 2) };
    }

    /** `unk_f2a5a5` and `unk_9cbc14`: the room point in the middle of the view, around the canvas's own middle. */
    private getViewPoint(): { x: number; y: number } {
        const canvas = this._room.canvas;

        if (!canvas) return { x: 0, y: 0 };

        const scale = this.signedScale;

        return {
            x: (((canvas.width / 2) - canvas.screenOffsetX) / scale) - (canvas.width / 2),
            y: (((canvas.height / 2) - canvas.screenOffsetY) / scale) - (canvas.height / 2),
        };
    }

    private setViewPoint(x: number, y: number): void {
        const canvas = this._room.canvas;

        if (!canvas) return;

        this.setOffset((canvas.width / 2) - ((x + (canvas.width / 2)) * this.signedScale), (canvas.height / 2) - ((y + (canvas.height / 2)) * this.signedScale));
    }

    private setOffset(x: number, y: number): void {
        this._room.setRoomInstanceRenderingCanvasOffset({ x, y });
    }

    /** `setScale`, whatever `zoom.enabled` says; the room's own camera follows it from `REE_ROOM_ZOOMED`. */
    private setScale(scale: number): void {
        this._room.canvas?.setScale(scale);
        this._room.dispatchEvent(new RoomEngineEvent(RoomEngineEvent.ROOM_ZOOMED, this._room.roomId));
    }

    private get signedScale(): number {
        const canvas = this._room.canvas;

        return canvas ? (canvas.isFlipped ? -canvas.scale : canvas.scale) : 1;
    }

    /** `unk_ab2c03`. */
    private restoreScale(): void {
        const { canvas } = this._room;

        if (canvas) canvas.geometry.scale = this._savedGeometryScale;

        this.setScale(this._savedScale);
    }

    /** `unk_be878d`: the camera is back, and the user's again. */
    private finishReturn(): void {
        this.restoreScale();
        this._returning = false;
        this._room.setCinematicControl(false);
        this._host.setState(NO_CONTROL);
        this._host.resetCamera();
    }

    /** `unk_0d1df8`: the user zooms, which ends the camera's own zoom - if they may. */
    private readonly onManualZoom = (event: RoomEngineEvent): void => {
        if ((event.roomId !== this._room.roomId) || (this._running && !this._zoomAllowed)) return;

        this._zoom = undefined;

        if (this._returning) this.finishReturn();

        this._room.canvas?.setTemporaryOffset(0, 0);
    };

    /** `unk_e5c148`. */
    private readonly onObjectRemoved = (event: RoomEngineObjectEvent): void => {
        if (event.roomId !== this._room.roomId) return;

        const { category, objectId } = event;

        for (const speech of this._speeches) {
            if (speech.matches(category, objectId)) speech.cancel();
        }

        if ((this._follow?.category === category) && (this._follow.objectId === objectId)) this._follow = undefined;

        if ((this._darkness?.targetCategory === category) && (this._darkness.targetId === objectId)) this._darkness.targetId = -1;
    };
}
