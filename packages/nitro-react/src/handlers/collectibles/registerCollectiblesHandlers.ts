/**
 * The collectibles hub's packets, and the answers to a token pack or shop offer purchase.
 *
 * Before the hub is built its tabs are not listening, so what they would take is dropped, as in
 * Flash.
 */
import {
    CollectableMintableItemTypesMessage,
    CollectibleMintableItemResultMessage,
    CollectibleMintingEnabledMessage,
    CollectibleMintTokenCountMessage,
    CollectibleMintTokenOffersMessage,
    CollectibleWalletAddressesMessage,
    NftBonusItemClaimResultMessage,
    NftClaimResultMessage,
    NftClaimsMessage,
    NftCollectionsMessage,
    NftCollectionsScoreMessage,
    NftRewardItemClaimResultMessage,
    NftStoreOffersMessage,
    NftStorePurchaseMessage,
    NftTransferAssetsResultMessage,
    NftTransferFeeMessage,
    PurchaseErrorMessage,
    PurchaseOKMessage,
    RedeemNftLootBoxResultMessage,
    RedeemNftLootBoxStateMessage,
} from '@nitrodevco/nitro-packets';

import {
    onCollectableMintableItemTypes,
    onCollectibleMintableItemResult,
    onCollectibleMintingEnabled,
    onCollectibleMintTokenCount,
    onCollectibleMintTokenOffers,
    onCollectiblesPurchaseAnswered,
    onCollectibleWalletAddresses,
    onCollectionClaimResult,
    onCollectorScore,
    onNftClaimResult,
    onNftClaims,
    onNftCollections,
    onNftStoreOffers,
    onNftStorePurchase,
    onNftTransferFee,
    onNftTransferResult,
    onRedeemNftLootBoxResult,
    onRedeemNftLootBoxState,
} from '#base/commands';
import { collectiblesStore } from '#base/context/collectibles';
import { WebSocketConnection } from '#base/context/communication';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerCollectiblesHandlers = ({ send, subscribe }: WebSocketConnection) => {
    /** The hub has been built: its tabs are listening. */
    const hubListening = () => collectiblesStore.getState().hubCreated;

    return subscribeAll(subscribe, [
        on(RedeemNftLootBoxStateMessage, data => onRedeemNftLootBoxState(data.state, data.openerAvatarId, data.reward)),
        on(RedeemNftLootBoxResultMessage, data => onRedeemNftLootBoxResult(data.resultCode)),

        on(CollectibleWalletAddressesMessage, (data) => {
            if (hubListening()) onCollectibleWalletAddresses(send, data.stardustWalletAddress, data.walletAddresses);
        }),
        on(NftCollectionsScoreMessage, (data) => {
            if (hubListening()) onCollectorScore(data.score, data.highestScore, data.level);
        }),

        on(NftCollectionsMessage, (data) => {
            if (hubListening()) onNftCollections(send, data.nftCollections);
        }),
        on(NftBonusItemClaimResultMessage, (data) => {
            if (hubListening()) onCollectionClaimResult(send, true, data.collectionId, data.walletAddress, data.success);
        }),
        on(NftRewardItemClaimResultMessage, (data) => {
            if (hubListening()) onCollectionClaimResult(send, false, data.collectionId, data.walletAddress, data.success);
        }),

        on(CollectibleMintTokenCountMessage, (data) => {
            if (hubListening()) onCollectibleMintTokenCount(send, data.totalTokens);
        }),
        on(CollectibleMintingEnabledMessage, (data) => {
            if (hubListening()) onCollectibleMintingEnabled(send, data.enabled);
        }),
        on(CollectableMintableItemTypesMessage, (data) => {
            if (hubListening()) onCollectableMintableItemTypes(send, data.collectibleProductItems);
        }),
        on(CollectibleMintTokenOffersMessage, (data) => {
            if (hubListening()) onCollectibleMintTokenOffers(data.tokenOffers);
        }),
        on(CollectibleMintableItemResultMessage, (data) => {
            if (hubListening()) onCollectibleMintableItemResult(send, data.mintResult);
        }),

        on(NftStoreOffersMessage, (data) => {
            if (hubListening()) onNftStoreOffers(send, data.nftStoreOffers);
        }),

        on(NftTransferFeeMessage, (data) => {
            if (hubListening()) onNftTransferFee(data.transferFee);
        }),
        on(NftTransferAssetsResultMessage, (data) => {
            if (hubListening()) onNftTransferResult(data.resultCode);
        }),

        on(NftClaimsMessage, (data) => {
            if (hubListening()) onNftClaims(data.nftClaims);
        }),
        on(NftClaimResultMessage, (data) => {
            if (hubListening()) onNftClaimResult(data.resultCode);
        }),

        // The confirmation of a token pack or shop offer. The catalogue's own handlers show the
        // purchase error alerts; this only takes the dialog down.
        on(NftStorePurchaseMessage, data => onNftStorePurchase(data.result)),
        on(PurchaseOKMessage, () => onCollectiblesPurchaseAnswered()),
        on(PurchaseErrorMessage, () => onCollectiblesPurchaseAnswered()),
    ]);
};
