/**
 * Asking for a talent track (`TalentTrackController`).
 *
 * Not ported: the talent track window. No parser is registered for the answer, so the request is all
 * that happens.
 */
import { GetTalentTrackComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { configBoolean } from '#base/context/system';
import { PerkCodes, userStore } from '#base/context/user';

/** Citizenship until it is passed (when that track is on), then helper. */
export const currentTalentTrack = () => {
    const citizenshipEnabled = configBoolean('talent.track.citizenship.enabled');
    const citizen = userStore.getState().perks.get(PerkCodes.Citizen)?.isAllowed === true;

    return (citizenshipEnabled && !citizen) ? 'citizenship' : 'helper';
};

export const requestTalentTrack = (send: Send, trackName: string) => send(new GetTalentTrackComposer({ trackName }));
