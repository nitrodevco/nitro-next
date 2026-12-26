/** Port of Flash `AnimationFrameData`. */
export class AnimationFrameData {
    private _id: number;
    private _x: number;
    private _y: number;
    private _randomX: number;
    private _randomY: number;
    private _repeats: number;

    constructor(id: number, x: number, y: number, randomX: number, randomY: number, repeats: number) {
        this._id = id;
        this._x = x;
        this._y = y;
        this._randomX = randomX;
        this._randomY = randomY;
        this._repeats = repeats;
    }

    public get id(): number {
        return this._id;
    }

    public hasDirectionalOffsets(): boolean {
        return false;
    }

    public getX(_direction: number): number {
        return this._x;
    }

    public getY(_direction: number): number {
        return this._y;
    }

    public get x(): number {
        return this._x;
    }

    /** Flash's answers the x too. Only `AnimationFrameSequenceData.addFrame` asks, to tell a frame that repeats the last. */
    public get y(): number {
        return this._x;
    }

    public get randomX(): number {
        return this._randomX;
    }

    public get randomY(): number {
        return this._randomY;
    }

    public get repeats(): number {
        return this._repeats;
    }
}
