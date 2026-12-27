/**
 * The collectibles hub's rewards tab (`RewardClaimsTab`): the wallets' claims with a "claim all"
 * button, or Frank when there is nothing to claim.
 */
import { claimAllRewards, getCollectibleProductName } from '#base/commands';
import { formatCollectiblesDate, useCollectiblesStore, wrapBaseItem } from '#base/context/collectibles';
import { useWebSocketContext } from '#base/context/communication';
import { useTranslation } from '#base/context/system';

import { CollectiblesTabWindow } from './CollectiblesTabWindow';
import { collectibleRewardItem, collectiblesLoadingBindings, useCollectiblesHover } from './collectiblesTemplate';

export const CollectiblesRewardsTab = () => {
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const ready = useCollectiblesStore(x => x.claimsReady);
    const claims = useCollectiblesStore(x => x.claims);
    const buttonEnabled = useCollectiblesStore(x => x.claimsButtonEnabled);
    const hover = useCollectiblesHover();
    const hasClaims = claims.length > 0;

    return (
        <CollectiblesTabWindow
            container="rewardsContainer"
            bindings={{
                ...collectiblesLoadingBindings(ready, hasClaims),
                no_content_container: { visible: ready && !hasClaims },
                itemlist: {
                    items: claims.map((claim) => {
                        const info = wrapBaseItem(claim.claimItem);

                        return collectibleRewardItem(`${claim.wallet}:${claim.claimId}`, info, {
                            name: getCollectibleProductName(info),
                            amount: `x${claim.claimLimit - claim.claimedAmount}`,
                            collection: `<b>${t('collectibles.claim.collection', '')}</b> ${t(`collectibles.set.${claim.claimItem.setId}`, '')}`,
                            expires: `<b>${t('collectibles.claim.expiration', '')}</b> ${formatCollectiblesDate(claim.validTo)}`,
                            wallet: claim.wallet,
                        }, hover);
                    }),
                },
                claim_button: { disabled: !buttonEnabled, onPointerTap: () => claimAllRewards(send) },
            }}
        />
    );
};
