/**
 * Build 140's `UnknownDefaultActionType_3ab8e5` with its settings preset
 * (`UnknownWiredUIPreset_8186c5`) - plays a screen effect for the affected users.
 *
 * Int params: `[ effect, duration in ms, strength in percent, shake ]`; a duration of 0 is "stay
 * active", which poison, dizzy, low health and blur offer. Switching to another effect falls back to a
 * timed one.
 */
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredBoolean, getWiredInt } from '../../WiredTriggerable';
import { ActionTypeCodes } from './actionCodes';
import { CINEMATIC_VIEWER_SOURCES } from './cinematicSources';

const POISON = 1;
const DIZZY = 2;
const FLASH = 3;
const SHOCK = 5;
const LOW_HEALTH = 6;
const CLEAR = 8;
const BLUR = 9;

/** The dropdown's effects, in its order. */
export const CINEMATIC_EFFECTS = [ 0, POISON, DIZZY, FLASH, 4, SHOCK, LOW_HEALTH, CLEAR, BLUR ];

export const CINEMATIC_EFFECT_DURATION = { min: 1000, max: 60000 };
export const CINEMATIC_EFFECT_STRENGTH = { min: 0, max: 100 };

/** The duration radio. */
export const CINEMATIC_EFFECT_TIMED = 0;
export const CINEMATIC_EFFECT_STAYS = 1;

export interface PlayCinematicEffectActionForm {
    effect: number;
    durationMode: number;
    duration: number;
    strength: number;
    shake: boolean;
}

/** Whether an effect may stay until another box clears it. */
export const canCinematicEffectStay = (effect: number): boolean => [ POISON, DIZZY, LOW_HEALTH, BLUR ].includes(effect);

/** Whether an effect only shows while wired controls the camera, which the warning under the dropdown says. */
export const needsCinematicCamera = (effect: number): boolean => [ DIZZY, FLASH, BLUR ].includes(effect);

export const hasCinematicEffectStrength = (effect: number): boolean => effect !== CLEAR;

/** Only the shock has the "add camera shake" option. */
export const hasCinematicEffectShake = (effect: number): boolean => effect === SHOCK;

/** The form with another effect: one that cannot stay is timed. */
export const withCinematicEffect = (form: PlayCinematicEffectActionForm, effect: number): PlayCinematicEffectActionForm =>
    ({ ...form, effect, durationMode: canCinematicEffectStay(effect) ? form.durationMode : CINEMATIC_EFFECT_TIMED });

export const playCinematicEffectAction: WiredElementDefinition<PlayCinematicEffectActionForm> = {
    holder: 'action',
    code: ActionTypeCodes.PLAY_CINEMATIC_EFFECT,
    createForm: (triggerable) => {
        const effect = getWiredInt(triggerable, 0);
        const duration = getWiredInt(triggerable, 1);

        return {
            effect,
            durationMode: ((duration === 0) && canCinematicEffectStay(effect)) ? CINEMATIC_EFFECT_STAYS : CINEMATIC_EFFECT_TIMED,
            duration: Math.max(CINEMATIC_EFFECT_DURATION.min, duration),
            strength: getWiredInt(triggerable, 2),
            shake: getWiredBoolean(triggerable, 3),
        };
    },
    readIntParams: form => [ form.effect, (form.durationMode === CINEMATIC_EFFECT_TIMED) ? form.duration : 0, form.strength, form.shake ? 1 : 0 ],
    ...CINEMATIC_VIEWER_SOURCES,
};
