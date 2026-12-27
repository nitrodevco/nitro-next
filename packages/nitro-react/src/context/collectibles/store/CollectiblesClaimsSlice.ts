/**
 * The rewards tab (`RewardClaimsTab`): the wallets still to ask for their claims (one every 600 ms,
 * and only while no answer is outstanding), the claims not yet claimed to their limit, and the claim
 * button.
 */
import type { INftClaim } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

type State = {
    claimsQueue: string[];
    claimsRequestInProgress: boolean;
    /** A claim-all is on its way. */
    claimsClaiming: boolean;
    claimsReady: boolean;
    /** In arrival order. */
    claims: INftClaim[];
    claimsButtonEnabled: boolean;
};

type Actions = {
    patchCollectiblesClaims: (patch: Partial<State>) => void;
};

export const CollectiblesClaimsSliceInitialState: State = {
    claimsQueue: [],
    claimsRequestInProgress: false,
    claimsClaiming: false,
    claimsReady: false,
    claims: [],
    claimsButtonEnabled: false,
};

export type CollectiblesClaimsSlice = State & Actions;

export const createCollectiblesClaimsSlice: StateCreator<CollectiblesClaimsSlice, [], [], CollectiblesClaimsSlice> = set => ({
    ...CollectiblesClaimsSliceInitialState,
    patchCollectiblesClaims: patch => set(patch),
});
