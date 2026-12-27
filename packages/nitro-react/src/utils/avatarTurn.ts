/**
 * The drag that turns the own avatar, from Habbo's JavaScript client, and the tile the turn faces on
 * release. Pure: the commands pass in the press point, times and directions.
 */

/** A point on the room canvas, in its own pixels. */
export interface AvatarTurnPoint {
    x: number;
    y: number;
}

/**
 * A move within 4 px of the press does nothing. The first one past it cancels the tracker if within
 * 250 ms of the press (a quick drag drags the room), else it anchors the turn: every 50 px from
 * there, towards the side dragged to, is one eighth of a turn, clockwise to the right.
 */
export class AvatarTurnTracker {
    /** How long the press is held, in ms, before a drag turns rather than drags the room. */
    public static readonly HOLD_MS = 250;
    /** How far, in px, the pointer moves from the press before the drag counts. */
    public static readonly START_DISTANCE = 4;
    /** How far, in px, the drag goes for each eighth of a turn. */
    public static readonly STEP_DISTANCE = 50;

    private _anchor: AvatarTurnPoint | undefined = undefined;
    private _direction: number | undefined = undefined;
    private _cancelled: boolean = false;

    /**
     * @param _press The press point.
     * @param _pressTime When the press was, in ms (`getTimer`).
     * @param _bodyDegrees The body's direction at the press, in degrees.
     * @param _headDegrees The head's direction at the press, in degrees.
     */
    constructor(
        private readonly _press: AvatarTurnPoint,
        private readonly _pressTime: number,
        private readonly _bodyDegrees: number,
        private readonly _headDegrees: number,
    ) { }

    /** The direction (0-7) the drag turns the avatar to, or `undefined` while it turns nothing. */
    public move(point: AvatarTurnPoint, time: number): number | undefined {
        if (!this._anchor) {
            if (!(Math.hypot(point.x - this._press.x, point.y - this._press.y) >= AvatarTurnTracker.START_DISTANCE)) return undefined;

            if ((time - this._pressTime) < AvatarTurnTracker.HOLD_MS) {
                this._cancelled = true;

                return undefined;
            }

            this._anchor = point;
        }

        const dx = point.x - this._anchor.x;
        const dy = point.y - this._anchor.y;
        const distance = Math.hypot(dx, dy) * ((dx < 0) ? -1 : 1);
        const steps = Math.floor(distance / AvatarTurnTracker.STEP_DISTANCE);

        this._direction = ((((Math.round(this._bodyDegrees / 45) + steps) % 8) + 8) % 8);

        return this._direction;
    }

    /** `undefined` before the drag turned the avatar. */
    public get direction(): number | undefined {
        return this._direction;
    }

    /** The drag came too soon after the press, so the room drags instead. */
    public get cancelled(): boolean {
        return this._cancelled;
    }

    public get bodyDegrees(): number {
        return this._bodyDegrees;
    }

    public get headDegrees(): number {
        return this._headDegrees;
    }
}

/**
 * The tile next to `x`, `y` in `direction`: 0 is north (y - 1), 2 east (x + 1), 4 south (y + 1), 6
 * west (x - 1), odd ones the diagonals between.
 */
export const avatarTurnTargetTile = (x: number, y: number, direction: number): AvatarTurnPoint => {
    const angle = (direction * Math.PI) / 4;

    return { x: x + Math.round(Math.sin(angle)), y: y - Math.round(Math.cos(angle)) };
};
