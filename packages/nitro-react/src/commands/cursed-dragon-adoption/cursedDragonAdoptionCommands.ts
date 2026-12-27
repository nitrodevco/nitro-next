/**
 * The cursed dragon adoption (`CursedDragonAdoptionController`, the `cursed_dragon_adoption/open`
 * link and its window's two adopt buttons).
 */
import { ClaimProductComposer, HasClaimedProductComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { cursedDragonAdoptionStore } from '#base/context/cursed-dragon-adoption';
import { configString, systemStore } from '#base/context/system';

const claimId = () => configString('cursed_dragon_adoption.claim_id') || 'cursed_dragon_adoption';

/** Asks whether the claim was taken, unless fetching, claiming or claimed, then shows the window. */
export const openCursedDragonAdoption = (send: Send) => {
    const id = claimId();

    if (cursedDragonAdoptionStore.getState().startFetching(id)) send(new HasClaimedProductComposer({ claimId: id }));

    systemStore.getState().showWindow('cursed_dragon_adoption');
};

/** Only while available; 0 is blue, 1 is purple. */
export const claimCursedDragon = (send: Send, choice: number) => {
    const { claimId: id, startClaiming } = cursedDragonAdoptionStore.getState();

    if (startClaiming(choice)) send(new ClaimProductComposer({ claimId: id, choice }));
};
