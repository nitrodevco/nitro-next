/**
 * One speech of build 140's cinematic camera (`UnknownClass_bb7890`): a line said by a user or a furni
 * in a card beside it, letter by letter when asked to, until its time is up, its "Next" is clicked, its
 * speaker leaves or wired closes it - which the server is told, once per line. It finds its own place
 * every frame: over the speaker, under it or beside it, wherever it covers the least of the speaker
 * and of the other cards. `CinematicSpeechView` draws it, from `getView` and, every frame, `position`.
 */
import { IRoom, RoomObjectCategoryEnum } from '@nitrodevco/nitro-api';
import { IWiredCinematicOperation, WiredCinematicSpeechDoneComposer } from '@nitrodevco/nitro-packets';

import type { Send } from '#base/context/communication';

import { cinematicFigureBounds, CinematicRect, intersectionArea, isEmptyRect, rectsIntersect } from './cinematicGeometry';
import { cinematicFlag, cinematicNumber } from './cinematicOperation';

/** `unk_d83861`: the card's fade, in ms. */
const FADE_TIME = 160;
/** `unk_622a82`: a letter's time when the line is revealed gradually, in ms. */
const LETTER_TIME = 30;
/** `unk_75ac84` and `unk_8c084f`: how long the speaker's highest place counts, in ms, and how fast the card sinks after it, per second. */
const HEAD_MEMORY = 3000;
const HEAD_SINK_SPEED = 1.5;
/** How far the card stays from its speaker, and how much lower it starts as it fades in. */
const GAP = 10;
const FADE_DROP = 5;

/** `UnknownClass_f7d470`: why a speech ended. */
const REASON_NEXT = 0;
const REASON_TIMEOUT = 1;
const REASON_CANCEL = 2;

export type CinematicSpeaker = { kind: 'avatar' | 'pet'; name: string; figure: string } | { kind: 'furni'; name: string };

/** What the card shows: the line and how its card is set, which `layoutOf` sizes it from. */
export interface CinematicSpeechContent {
    speaker: CinematicSpeaker;
    category: RoomObjectCategoryEnum;
    objectId: number;
    text: string;
    /** The card keeps room for "Next", whether or not it shows yet. */
    hasNext: boolean;
    portraitRight: boolean;
}

export interface CinematicSpeechLayout {
    width: number;
    height: number;
    /** `unk_301bfd`: the card without what its pointer needs. */
    bodyHeight: number;
    text: { x: number; width: number; height: number; fontSize: number };
    /** The line as markup, and where in it each number of letters ends. */
    markup: string;
    offsets: readonly number[];
    letters: string;
    tabStops: readonly number[];
    portrait: { x: number; y: number };
    next: { x: number; y: number; width: number };
    nameWidth: number;
}

export interface CinematicSpeechView {
    content: CinematicSpeechContent;
    layout: CinematicSpeechLayout;
    /** How many letters show. */
    letters: number;
    nextVisible: boolean;
    /** Where along the card its pointer is, and whether it is on the top. */
    pointerX: number;
    pointerOnTop: boolean;
}

export interface CinematicSpeechHost {
    room: IRoom;
    send: Send;
    speakerOf: (category: RoomObjectCategoryEnum, objectId: number) => CinematicSpeaker | undefined;
    /** The card's layout in an area; nothing while what it is measured by is still loading, and the card waits for it. */
    layoutOf: (content: CinematicSpeechContent, areaWidth: number, areaHeight: number) => CinematicSpeechLayout | undefined;
}

let nextKey = 1;

export class CinematicSpeech {
    public readonly key = nextKey++;
    /** Where the card is this frame; `alpha` 0 while it does not show. */
    public readonly position = { x: 0, y: 0, alpha: 0 };

    private readonly _category: RoomObjectCategoryEnum;
    private readonly _objectId: number;
    private readonly _listeners: Set<() => void> = new Set();
    private _operation: IWiredCinematicOperation;
    private _queued: IWiredCinematicOperation | undefined = undefined;
    private _content: CinematicSpeechContent | undefined = undefined;
    private _layout: CinematicSpeechLayout | undefined = undefined;
    private _layoutArea = { width: -1, height: -1 };
    private _view: CinematicSpeechView | undefined = undefined;
    private _elapsed: number = 0;
    private _fade: number = 0;
    private _closing: boolean = false;
    private _complete: boolean = false;
    private _answered: boolean = false;
    private _nextVisible: boolean = false;
    private _lastRect: CinematicRect | undefined = undefined;
    private _lastAnchor: { x: number; y: number } | undefined = undefined;
    private _heads: { time: number; y: number }[] = [];
    private _headY: number | undefined = undefined;
    private _clock: number = 0;
    private _flipped: boolean = false;

    constructor(private readonly _host: CinematicSpeechHost, operation: IWiredCinematicOperation) {
        this._category = cinematicNumber(operation, 0);
        this._objectId = cinematicNumber(operation, 1);
        this._operation = operation;
        this.begin(operation);
    }

    public matches(category: RoomObjectCategoryEnum, objectId: number): boolean {
        return (this._category === category) && (this._objectId === objectId);
    }

    public get complete(): boolean {
        return this._complete;
    }

    /** What the card shows; the same object until something of it changes. Nothing before it was first laid out. */
    public readonly getView = (): CinematicSpeechView | undefined => this._view;

    public readonly subscribe = (listener: () => void): (() => void) => {
        this._listeners.add(listener);

        return () => this._listeners.delete(listener);
    };

    /** The speaker's next line: this one fades out first. */
    public replace(operation: IWiredCinematicOperation): void {
        this._queued = operation;
        this._closing = true;
        this._nextVisible = false;
    }

    /** The speaker left: neither this line nor the one waiting for it is said to its end. */
    public cancel(): void {
        this.answer(REASON_CANCEL);

        if (this._queued) this.send(this._queued, REASON_CANCEL);

        this.close();
    }

    public close(): void {
        this._queued = undefined;
        this._closing = true;
        this._nextVisible = false;
    }

    /** A click on the card, which only counts while "Next" shows. */
    public readonly next = (): void => {
        if (this._closing || !this._nextVisible) return;

        this.answer(REASON_NEXT);
        this.close();
    };

    /** Steps the card and places it in `area`, clear of the `taken` rects, to which it adds its own. */
    public update(time: number, area: CinematicRect, taken: CinematicRect[]): void {
        if (this._complete) return;

        if (!this.measure(area) && !this._closing) return;

        if (this._closing) {
            this._fade = Math.max(0, this._fade - (time / FADE_TIME));

            if (this._fade === 0) {
                if (!this._queued) {
                    this._complete = true;

                    return;
                }

                this.begin(this._queued);

                if (this._complete || !this.measure(area)) {
                    this.position.alpha = 0;

                    return;
                }
            }
        } else {
            this._fade = Math.min(1, this._fade + (time / FADE_TIME));
            this._elapsed += time;
        }

        const layout = this._layout;

        if (!layout) return;

        const gradual = cinematicFlag(this._operation, 3);
        const length = layout.letters.length;
        const shownAt = FADE_TIME + (gradual ? (length * LETTER_TIME) : 0);
        const timeout = cinematicNumber(this._operation, 2);
        const nextDelay = cinematicNumber(this._operation, 4);

        if (!this._closing && (timeout > 0) && (this._elapsed >= (shownAt + timeout))) {
            this.answer(REASON_TIMEOUT);
            this.close();
        }

        this._nextVisible = !this._closing && (nextDelay >= 0) && (this._elapsed >= (shownAt + nextDelay));

        let letters = gradual ? Math.min(length, Math.trunc(Math.max(0, this._elapsed - FADE_TIME) / LETTER_TIME)) : length;

        // Never half of a surrogate pair.
        if ((letters > 0) && (letters < length) && /[\uD800-\uDBFF]/.test(layout.letters[letters - 1])) letters--;

        this.placeInRoom(time, area, taken, layout, letters);
    }

    private placeInRoom(time: number, area: CinematicRect, taken: CinematicRect[], layout: CinematicSpeechLayout, letters: number): void {
        const { room } = this._host;
        const canvas = room.canvas;
        const location = room.getRoomObjectScreenLocation(this._objectId, this._category);
        const bounds = (canvas && location) ? this.getScreenBounds(location, canvas.isFlipped ? -canvas.scale : canvas.scale) : undefined;

        // The speaker is gone: the card fades out where it was.
        if ((!bounds || !location) && this._closing && this._lastRect && this._lastAnchor) {
            this.show(this._lastRect, this._lastAnchor, layout, letters);
            taken.push(this._lastRect);

            return;
        }

        if (!canvas || !bounds || !location || isEmptyRect(bounds) || !rectsIntersect(area, bounds)) {
            this.position.alpha = 0;

            return;
        }

        const unit = canvas.scale * canvas.geometry.scale;
        const headY = this.trackHead((bounds.y - location.y) / unit, canvas.isFlipped, time);
        const anchor = { x: location.x, y: Math.max(area.y, location.y + (headY * unit)) };
        const rect = placeSpeech(anchor, bounds, layout, area, taken);

        this._lastRect = rect;
        this._lastAnchor = anchor;
        this.show(rect, anchor, layout, letters);
        taken.push(rect);
    }

    /** `begin`: a line starts, or is over at once when its speaker is not in the room. */
    private begin(operation: IWiredCinematicOperation): void {
        this._operation = operation;
        this._queued = undefined;
        this._elapsed = 0;
        this._fade = 0;
        this._closing = false;
        this._complete = false;
        this._answered = false;
        this._nextVisible = false;
        this._layout = undefined;
        this._layoutArea = { width: -1, height: -1 };

        const speaker = this._host.speakerOf(this._category, this._objectId);

        if (!speaker) {
            this.answer(REASON_CANCEL);
            this._complete = true;

            return;
        }

        this._content = {
            speaker,
            category: this._category,
            objectId: this._objectId,
            text: operation.text ?? '',
            hasNext: cinematicNumber(operation, 4) >= 0,
            portraitRight: cinematicFlag(operation, 6),
        };
    }

    private measure(area: CinematicRect): boolean {
        if (this._layout && (this._layoutArea.width === area.width) && (this._layoutArea.height === area.height)) return true;

        const layout = this._content && this._host.layoutOf(this._content, area.width, area.height);

        if (!layout) return false;

        this._layout = layout;
        this._layoutArea = { width: area.width, height: area.height };

        return true;
    }

    private answer(reason: number): void {
        if (this._answered) return;

        this._answered = true;
        this.send(this._operation, reason);
    }

    private send(operation: IWiredCinematicOperation, reason: number): void {
        this._host.send(new WiredCinematicSpeechDoneComposer({ roomId: this._host.room.roomId, speechId: cinematicNumber(operation, 5), reason }));
    }

    /**
     * `unk_62f502`: the top of the speaker the card stands on - the highest of the last three seconds,
     * so a wave or a hop does not bounce it, which it rises to at once and sinks from slowly.
     */
    private trackHead(y: number, flipped: boolean, time: number): number {
        if (flipped !== this._flipped) {
            this._heads = [];
            this._headY = undefined;
            this._flipped = flipped;
        }

        this._clock += time;

        const heads = this._heads;

        while (heads.length && ((this._clock - heads[0].time) >= HEAD_MEMORY)) heads.shift();

        while (heads.length && (heads[heads.length - 1].y >= y)) heads.pop();

        heads.push({ time: this._clock, y });

        const highest = heads[0].y;

        this._headY = (this._headY === undefined) ? highest : Math.min(highest, this._headY + (HEAD_SINK_SPEED * Math.min(time, 50) / 1000));

        return this._headY;
    }

    /** `unk_29413a`: the speaker's bounds on screen, an avatar's without its bubbles and shadow. */
    private getScreenBounds(location: { x: number; y: number }, scale: number): CinematicRect | undefined {
        const visualization = this._host.room.getRoomObject(this._objectId, this._category)?.visualization;
        const bounds = visualization && cinematicFigureBounds(visualization, true);

        if (!bounds) return undefined;

        return {
            x: location.x + (((scale < 0) ? (bounds.x + bounds.width) : bounds.x) * scale),
            y: location.y + (((scale < 0) ? (bounds.y + bounds.height) : bounds.y) * scale),
            width: bounds.width * Math.abs(scale),
            height: bounds.height * Math.abs(scale),
        };
    }

    /** `UnknownClass_b4aa8d.render`. */
    private show(rect: CinematicRect, anchor: { x: number; y: number }, layout: CinematicSpeechLayout, letters: number): void {
        this.position.x = Math.round(rect.x);
        this.position.y = Math.round(rect.y + ((1 - this._fade) * FADE_DROP));
        this.position.alpha = this._fade;

        const pointerX = Math.round(Math.max(24, Math.min(layout.width - 24, anchor.x - this.position.x)));
        const pointerOnTop = anchor.y < (rect.y + (layout.height / 2));
        const view = this._view;

        if (!this._content || (view && (view.content === this._content) && (view.layout === layout) && (view.letters === letters) && (view.nextVisible === this._nextVisible) && (view.pointerX === pointerX) && (view.pointerOnTop === pointerOnTop))) return;

        this._view = { content: this._content, layout, letters, nextVisible: this._nextVisible, pointerX, pointerOnTop };

        for (const listener of this._listeners) listener();
    }
}

/** `place`: over the speaker, under it, or beside it - the first that covers nothing, else the one that covers least. */
const placeSpeech = (anchor: { x: number; y: number }, bounds: CinematicRect, { width, height }: CinematicSpeechLayout, area: CinematicRect, taken: readonly CinematicRect[]): CinematicRect => {
    const above = anchor.y - height - GAP;
    const places = [
        { x: anchor.x - (width / 2), y: above },
        { x: anchor.x - (width / 2), y: bounds.y + bounds.height + GAP },
        { x: bounds.x - width - GAP, y: above },
        { x: bounds.x + bounds.width + GAP, y: above },
    ].map(({ x, y }): CinematicRect => ({
        x: Math.max(area.x, Math.min(area.x + area.width - width, x)),
        y: Math.max(area.y, Math.min(area.y + area.height - height, y)),
        width,
        height,
    }));

    let best = places[0];
    let bestCovered = Infinity;

    for (const place of places) {
        const covered = [ bounds, ...taken ].reduce((sum, rect) => sum + intersectionArea(place, rect), 0);

        if (covered < bestCovered) {
            best = place;
            bestCovered = covered;
        }

        if (covered === 0) break;
    }

    return best;
};
