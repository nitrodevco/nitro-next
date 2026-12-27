/** A sound the sound manager hands out (`IHabboSound`). Times are seconds. */
export interface IHabboSound {
    play(length?: number): boolean;
    stop(): boolean;
    volume: number;
    position: number;
    readonly length: number;
    readonly ready: boolean;
    readonly finished: boolean;
    fadeOutSeconds: number;
    fadeInSeconds: number;
}
