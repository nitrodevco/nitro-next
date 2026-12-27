/**
 * A number that travels to its target over a fixed time instead of jumping, counting the shared
 * ticker's `deltaMS`. The client's slides share it.
 *
 * A new target mid-way starts a new run from wherever the value has got to. The first render takes
 * the target as it is, so nothing slides in on mount, unless `initial` says where the value starts.
 */
import { GetTicker } from '@nitrodevco/nitro-renderer';
import { Ticker } from 'pixi.js';
import { useEffect, useState } from 'react';

/** Maps a run's elapsed fraction (0 to 1) onto how far along the value is. */
export type TweenEase = (progress: number) => number;

export const easeOutCubic: TweenEase = progress => 1 - Math.pow(1 - progress, 3);

/** `pow(t, 1 / rate)`. At the rate of 1 every caller passes, that is a straight line. */
export const motionEaseOut = (rate: number): TweenEase => progress => Math.pow(progress, 1 / rate);

/**
 * Linear. Built here so a view never calls into this module while it loads: `#base/hooks` and the
 * views import each other, and a module-level `motionEaseOut(1)` in a view can run before this file
 * has been evaluated.
 */
export const motionEaseOutRate1: TweenEase = motionEaseOut(1);

interface TweenState {
    from: number;
    to: number;
    value: number;
    /** Bumped for every new target, so a tick from a run that was replaced changes nothing. */
    run: number;
}

/**
 * `target`, reached over `durationMs` along `ease`. Pass a module-level `ease`: a run restarts when
 * it changes. The slide is under way while the returned value is not yet `target`; `initial` makes
 * it slide on mount.
 */
export const useTween = (target: number, durationMs: number, ease: TweenEase, initial: number = target): number => {
    const [ tween, setTween ] = useState<TweenState>({ from: initial, to: initial, value: initial, run: 0 });

    // Adjusted during render, not in an effect.
    if (target !== tween.to) setTween({ from: tween.value, to: target, value: tween.value, run: tween.run + 1 });

    const { from, to, run } = tween;

    useEffect(() => {
        if (from === to) return;

        let elapsed = 0;

        const tick = (ticker: Ticker) => {
            elapsed += ticker.deltaMS;

            const progress = (durationMs > 0) ? Math.min(1, elapsed / durationMs) : 1;
            const value = (progress >= 1) ? to : (from + ((to - from) * ease(progress)));

            setTween(previous => ((previous.run === run) ? { ...previous, value } : previous));

            if (progress >= 1) GetTicker().remove(tick);
        };

        GetTicker().add(tick);

        return () => {
            GetTicker().remove(tick);
        };
    }, [ from, to, run, durationMs, ease ]);

    return tween.value;
};
