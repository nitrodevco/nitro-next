/** The collectibles hub (`CollectiblesView`): its tabs and wallets. */
import { GetCollectibleWalletAddressesComposer, GetCollectorScoreComposer } from '@nitrodevco/nitro-packets';

import { COLLECTIBLES_STARDUST_WALLET_DISPLAY_NAME, collectiblesStore } from '#base/context/collectibles';
import { Send } from '#base/context/communication';

import { setCollectionsActiveWallet } from './collectiblesCollectionsCommands';
import { initializeMintData, setMintActiveWallet } from './collectiblesMintCommands';
import { requestRewardClaims } from './collectiblesRewardClaimsCommands';
import { requestNftStoreOffers } from './collectiblesShopCommands';
import { initializeTransferData, initializeTransferWallets } from './collectiblesTransferCommands';

/**
 * Builds the hub once: asks for the wallets and builds every tab, each asking for what it shows.
 * Later calls do nothing, as the hub is then only shown and hidden.
 */
export const createCollectiblesHub = (send: Send) => {
    const state = collectiblesStore.getState();

    if (state.hubCreated) return;

    state.patchCollectiblesHub({ hubCreated: true });

    // The rewards tab starts not ready, with the claim button disabled.
    state.patchCollectiblesClaims({ claimsReady: false, claimsButtonEnabled: false });

    requestCollectibleWalletAddresses(send);

    // The collections tab is not ready until a wallet is chosen.
    state.patchCollectiblesCollections({ collectionsReady: false });
    initializeMintData(send);
    initializeTransferData(send);
    requestNftStoreOffers(send);
};

const requestCollectibleWalletAddresses = (send: Send) => {
    const { walletsRequesting, patchCollectiblesHub } = collectiblesStore.getState();

    if (walletsRequesting) return;

    patchCollectiblesHub({ walletsRequesting: true });
    send(new GetCollectibleWalletAddressesComposer({}));
};

export const selectCollectiblesTab = (tab: string) => collectiblesStore.getState().patchCollectiblesHub({ currentTab: tab });

export const getNonStardustWallets = (): string[] | null => {
    const { walletAddresses, stardustWallet } = collectiblesStore.getState();

    if (!walletAddresses) return null;

    return walletAddresses.filter(wallet => wallet !== stardustWallet);
};

/** The Collector wallet is listed by its display name. */
export const getCollectiblesWalletLabel = (wallet: string): string => ((wallet === collectiblesStore.getState().stardustWallet) ? COLLECTIBLES_STARDUST_WALLET_DISPLAY_NAME : wallet);

/**
 * The collections and rewards tabs get all wallets (the latter asks each for its claims), the
 * transfer tab all but the Collector wallet, and the first becomes active.
 */
export const onCollectibleWalletAddresses = (send: Send, stardustWallet: string, walletAddresses: string[]) => {
    collectiblesStore.getState().patchCollectiblesHub({ walletsRequesting: false, walletAddresses, stardustWallet });

    initializeTransferWallets(getNonStardustWallets() ?? []);
    requestRewardClaims(send, walletAddresses);
    setCollectiblesActiveWalletIndex(send, 0);
};

/** An index out of range, or the active wallet, changes nothing. */
export const setCollectiblesActiveWalletIndex = (send: Send, index: number) => {
    const { walletAddresses, activeWallet, patchCollectiblesHub } = collectiblesStore.getState();

    if (!walletAddresses) return;

    if ((walletAddresses.length > 0) && ((index < 0) || (index >= walletAddresses.length) || (walletAddresses[index] === activeWallet))) return;

    const wallet = (walletAddresses.length > 0) ? walletAddresses[index] : null;

    patchCollectiblesHub({ activeWallet: wallet });

    setCollectionsActiveWallet(send, wallet);
    setMintActiveWallet(send, wallet);

    if (wallet !== null) send(new GetCollectorScoreComposer({ walletAddress: wallet }));
};

/** The level colour steps every five levels. */
export const onCollectorScore = (score: number, highestScore: number, level: number) => {
    let levelColor: number;

    switch (Math.max(0, Math.trunc((level - 1) / 5))) {
        case 0: levelColor = 8162450; break;
        case 1: levelColor = 2529547; break;
        case 2: levelColor = 32234; break;
        case 3: levelColor = 13828339; break;
        default: levelColor = 15571457;
    }

    collectiblesStore.getState().patchCollectiblesHub({ score, highestScore, level, levelColor });
};
