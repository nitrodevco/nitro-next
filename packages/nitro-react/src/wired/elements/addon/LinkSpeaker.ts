/**
 * The stack's Links speak what they send or receive in a chat bubble, style 253
 * (`wf_xtra_link_speaker`, `AddonCodes.LINK_SPEAKER`).
 *
 * Int params: `[ message, dataframe ]`, each 1 when it speaks for those. The add-on always picks
 * furni (`forceFurniSelection`).
 */
import type { WiredElementDefinition } from '../../WiredElement';
import { getWiredBoolean } from '../../WiredTriggerable';
import { AddonCodes } from './addonCodes';

export interface LinkSpeakerForm {
    message: boolean;
    dataframe: boolean;
}

export const linkSpeakerAddon: WiredElementDefinition<LinkSpeakerForm> = {
    holder: 'addon',
    code: AddonCodes.LINK_SPEAKER,
    createForm: triggerable => ({ message: getWiredBoolean(triggerable, 0), dataframe: getWiredBoolean(triggerable, 1) }),
    readIntParams: form => [ form.message ? 1 : 0, form.dataframe ? 1 : 0 ],
    forceFurniSelection: () => true,
};
