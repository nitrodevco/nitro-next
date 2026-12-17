/**
 * The screen effects of build 140's cinematic camera (`UnknownClass_971896`, and
 * `UnknownClass_0e5e59.unk_f08298`, `unk_46dcb4` and `unk_db7d2d`, which start and run them): which
 * play, how strong each is this frame, and how far they sway or shake the camera. What they look
 * like is `cinematicEffectsLayer`'s.
 */
import { CinematicTween } from './cinematicTween';

export const CINEMATIC_FX_DAMAGE = 0;
export const CINEMATIC_FX_POISON = 1;
export const CINEMATIC_FX_DIZZY = 2;
export const CINEMATIC_FX_FLASH = 3;
export const CINEMATIC_FX_HEAL = 4;
export const CINEMATIC_FX_SHOCK = 5;
export const CINEMATIC_FX_LOW_HEALTH = 6;
export const CINEMATIC_FX_CLEAR = 8;
export const CINEMATIC_FX_BLUR = 9;

/** `unk_ffe298`: effects that play only while the camera is controlled. */
const CONTROLLED_ONLY: ReadonlySet<number> = new Set([ CINEMATIC_FX_DIZZY, CINEMATIC_FX_FLASH, CINEMATIC_FX_BLUR ]);

/** The effects that may go on until they are cleared, with duration 0. */
const ENDLESS: ReadonlySet<number> = new Set([ CINEMATIC_FX_POISON, CINEMATIC_FX_DIZZY, CINEMATIC_FX_LOW_HEALTH, CINEMATIC_FX_BLUR ]);

/** `unk_ad1bf1` and `unk_f7cd72`: the shortest effect, and how long one takes to come in or fade, in ms. */
const MINIMUM_DURATION = 1000;
const FADE_TIME = 200;

export interface CinematicEffect {
    type: number;
    /** In ms; 0 plays on until the effect is cleared. */
    duration: number;
    strength: number;
    shake: boolean;
    /** Since it first started, which the pulses run on, and since it was last started again. */
    elapsed: number;
    runTime: number;
    opacity: number;
    transition: CinematicTween<CinematicEffect>;
}

/** `unk_46dcb4`: takes an effect to a strength from what it shows now, and starts its time again. */
const retarget = (effect: CinematicEffect, strength: number, duration: number) => {
    effect.strength *= effect.opacity;
    effect.opacity = 1;
    effect.duration = duration;
    effect.runTime = 0;

    let time = Math.max(FADE_TIME, duration);

    if (strength > 0) {
        if (effect.type === CINEMATIC_FX_HEAL) time = duration / 2;
        else time = (duration === 0) ? FADE_TIME : Math.min(FADE_TIME, duration / 2);
    }

    effect.transition = new CinematicTween(effect, time).animate('strength', strength);
};

/** `unk_bc29db`: fades every effect out. */
export const clearCinematicEffects = (effects: readonly CinematicEffect[], duration: number = MINIMUM_DURATION): void => {
    for (const effect of effects) retarget(effect, 0, duration);
};

/**
 * `unk_f08298`, the effect operation: type, duration, strength in percent, shake. An effect already
 * playing takes the new strength and time; one asked for at strength 0 that is not playing is nothing.
 */
export const startCinematicEffect = (effects: CinematicEffect[], controlled: boolean, type: number, duration: number, strength: number, shake: boolean): void => {
    if (!controlled && CONTROLLED_ONLY.has(type)) return;

    if ((duration !== 0) || !ENDLESS.has(type)) duration = Math.max(MINIMUM_DURATION, duration);

    if (type === CINEMATIC_FX_CLEAR) {
        clearCinematicEffects(effects, duration);

        return;
    }

    const playing = effects.find(effect => effect.type === type);

    if (playing) {
        if (strength > 0) playing.shake = shake;

        retarget(playing, strength, duration);

        return;
    }

    if (strength === 0) return;

    const effect = { type, duration, strength: 0, shake, elapsed: 0, runTime: 0, opacity: 0 } as CinematicEffect;

    retarget(effect, strength, duration);
    effects.push(effect);
};

/** How much of the effect shows at its run time, by the way its type comes and goes. */
const opacityOf = (effect: CinematicEffect): number => {
    const progress = (effect.duration === 0) ? 0 : Math.min(1, effect.runTime / effect.duration);

    switch (effect.type) {
        case CINEMATIC_FX_DAMAGE:
        case CINEMATIC_FX_FLASH:
        case CINEMATIC_FX_SHOCK: {
            const rise = effect.transition.duration;

            return Math.pow(1 - Math.max(0, (effect.runTime - rise) / (effect.duration - rise)), 2);
        }
        case CINEMATIC_FX_HEAL:
            return (progress < 0.5) ? 1 : Math.sin(progress * Math.PI);
        default:
            return (effect.duration > 0) ? Math.min(1, (effect.duration - effect.runTime) / FADE_TIME) : 1;
    }
};

/** `unk_db7d2d`: steps every effect, dropping those that ended, and adds their sway and shake to `offset`. */
export const advanceCinematicEffects = (effects: CinematicEffect[], time: number, controlled: boolean, canvasScale: number, offset: { x: number; y: number }): void => {
    for (let i = effects.length - 1; i >= 0; i--) {
        const effect = effects[i];

        if (!controlled && CONTROLLED_ONLY.has(effect.type)) {
            effects.splice(i, 1);

            continue;
        }

        effect.elapsed += time;
        effect.runTime += time;

        const fadingOut = effect.transition.getEndValue('strength') === 0;

        effect.transition.advance(time);

        if (fadingOut ? effect.transition.isComplete : ((effect.duration > 0) && (effect.runTime >= effect.duration))) {
            effects.splice(i, 1);

            continue;
        }

        if (!fadingOut) effect.opacity = opacityOf(effect);

        const amount = effect.opacity * effect.strength;

        if (effect.type === CINEMATIC_FX_DIZZY) {
            offset.x += Math.sin(effect.elapsed * 0.0018) * 36 * amount * canvasScale;
            offset.y += Math.sin(effect.elapsed * 0.0024) * 18 * amount * canvasScale;
        } else if ((effect.type === CINEMATIC_FX_SHOCK) && effect.shake) {
            offset.x += Math.sin(effect.elapsed * 0.13) * 12 * amount;
            offset.y += Math.sin(effect.elapsed * 0.17) * 12 * amount;
        }
    }
};

/** `UnknownClass_6a3629.unk_60e2f7`: the blur effect at full strength, in pixels of the room's view. */
const FULL_BLUR = 20;

/** The blur the effects put on the room this frame, in pixels. */
export const cinematicBlurOf = (effects: readonly CinematicEffect[]): number => {
    const effect = effects.find(({ type }) => type === CINEMATIC_FX_BLUR);

    return effect ? (effect.opacity * effect.strength * FULL_BLUR) : 0;
};
