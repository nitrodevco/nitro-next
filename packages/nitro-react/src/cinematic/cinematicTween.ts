/**
 * The easings and the property tween build 140's cinematic camera moves with (`Transitions`, and
 * `Tween` with its linear transition): a tween reads where a value starts on its first step, so one
 * made over another goes on from wherever that had got to.
 */

/** `MOVE`'s easings in the packet's order (`UnknownClass_0e5e59`): 0 and 1 are both linear. */
export const CINEMATIC_EASINGS: readonly ((progress: number) => number)[] = [
    progress => progress,
    progress => progress,
    progress => Math.pow(progress, 3),
    progress => Math.pow(progress - 1, 3) + 1,
    progress => ((progress < 0.5) ? (Math.pow(progress * 2, 3) / 2) : ((Math.pow((progress * 2) - 2, 3) / 2) + 1)),
];

interface TweenedValue<Key> {
    key: Key;
    from: number | undefined;
    to: number;
}

type NumericKey<Target> = { [Key in keyof Target]: Target[Key] extends number ? Key : never }[keyof Target];

export class CinematicTween<Target> {
    /** In ms; `Tween` takes at least a tenth of one. */
    public readonly duration: number;

    private readonly _values: TweenedValue<NumericKey<Target>>[] = [];
    private _elapsed: number = 0;

    constructor(private readonly _target: Target, duration: number) {
        this.duration = Math.max(0.1, duration);
    }

    public animate(key: NumericKey<Target>, to: number): this {
        this._values.push({ key, from: undefined, to });

        return this;
    }

    public advance(time: number): void {
        if ((time <= 0) || this.isComplete) return;

        this._elapsed = Math.min(this.duration, this._elapsed + time);

        const progress = this._elapsed / this.duration;
        const target = this._target as Record<NumericKey<Target>, number>;

        for (const value of this._values) {
            value.from ??= target[value.key];
            target[value.key] = value.from + ((value.to - value.from) * progress);
        }
    }

    public get isComplete(): boolean {
        return this._elapsed >= this.duration;
    }

    public getEndValue(key: NumericKey<Target>): number | undefined {
        return this._values.find(value => value.key === key)?.to;
    }
}
