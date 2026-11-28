/**
 * The drag that turns the own avatar in Habbo's build 116 - the tracker `RoomDesktop` keeps while
 * the press that began on the avatar is held (`UnknownClass_e10df4`), and the tile the turn faces
 * (`RoomDesktop.unk_5d91aa`, on the release).
 *
 * Pure: the press point, times and directions come in, so the commands pass what the room holds.
 */

/** A point on the room canvas, in its own pixels. */
export interface AvatarTurnPoint {
    x: number;
    y: number;
}

/**
 * `UnknownClass_e10df4`: where the press was, when, and the directions the avatar had then. A move
 * within 4 px of the press does nothing; the first one past it cancels the tracker if it comes within
 * 250 ms of the press (a quick drag drags the room) and is otherwise the anchor the turn is measured
 * from: every 50 px from it, signed by the side it is dragged to, is one eighth of a turn, clockwise
 * to the right.
 */
export class AvatarTurnTracker {
    /** `unk_ec409c`: how long the press is held, in ms, before a drag turns rather than drags the room. */
    public static readonly HOLD_MS = 250;
    /** `unk_20acbb`: how far, in px, the pointer moves from the press before the drag counts. */
    public static readonly START_DISTANCE = 4;
    /** `unk_50d413`: how far, in px, the drag goes for each eighth of a turn. */
    public static readonly STEP_DISTANCE = 50;

    private _anchor: AvatarTurnPoint | undefined = undefined;
    private _direction: number | undefined = undefined;
    private _cancelled: boolean = false;

    /**
     * @param _press `unk_367d37`, the press point.
     * @param _pressTime `unk_5cf350`, when the press was, in ms (`getTimer`).
     * @param _bodyDegrees `unk_c1d9d2`, the body's direction at the press, in degrees.
     * @param _headDegrees `unk_4d1e4c`, the head's direction at the press, in degrees.
     */
    constructor(
        private readonly _press: AvatarTurnPoint,
        private readonly _pressTime: number,
        private readonly _bodyDegrees: number,
        private readonly _headDegrees: number,
    ) { }

    /** `move`: the direction (0-7) the drag turns the avatar to, or `undefined` while it turns nothing. */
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

    /** The direction the avatar was last turned to, `undefined` before the drag turned it. */
    public get direction(): number | undefined {
        return this._direction;
    }

    /** The drag came too soon after the press: the tracker is dropped and the room drags. */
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
 * `unk_5d91aa`'s release: the tile next to `x`, `y` in `direction` - 0 is north (y - 1), 2 east
 * (x + 1), 4 south (y + 1), 6 west (x - 1), the odd ones the diagonals between.
 */
export const avatarTurnTargetTile = (x: number, y: number, direction: number): AvatarTurnPoint => {
    const angle = (direction * Math.PI) / 4;

    return { x: x + Math.round(Math.sin(angle)), y: y - Math.round(Math.cos(angle)) };
};
