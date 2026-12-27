/**
 * The stack runs a random pick of its effects: how many to pick (`pickamount`, 1 to 100) and how
 * many to skip (`skipactions`, 0 to 100) (`wf_xtra_random`).
 *
 * Int params: `[ skip, pick ]`, the reverse of the order the sliders are shown in.
 */
import { clampSliderValue } from '../../common/WiredUtil';
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredInt } from '../../WiredTriggerable';
import { AddonCodes } from './addonCodes';

/** Both sliders' maximum. */
export const RANDOM_EFFECT_MAX = 100;

export interface RandomEffectAddonForm {
    skip: number;
    pick: number;
}

export const randomEffectAddon: WiredElementDefinition<RandomEffectAddonForm> = {
    holder: 'addon',
    code: AddonCodes.RANDOM,
    createForm: triggerable => ({
        skip: clampSliderValue(getWiredInt(triggerable, 0), 0, RANDOM_EFFECT_MAX),
        pick: clampSliderValue(getWiredInt(triggerable, 1), 1, RANDOM_EFFECT_MAX),
    }),
    readIntParams: form => [ form.skip, form.pick ],
};
