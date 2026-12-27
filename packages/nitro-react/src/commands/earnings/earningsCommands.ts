/**
 * What the vault does (`EarningsController`, `EarningsView`). Each sends its packet and writes
 * `earningsStore`.
 *
 * The reference server (turbo-cloud) answers none of the income reward packets, so the vault shows
 * zeroes until a server does.
 *
 * Not ported: the credit vault's withdraw and shop buttons, which `vault_view.xml` no longer has,
 * and `getCreditVaultStatus`, which the client never calls.
 */
import { IncomeRewardClaimComposer, IncomeRewardStatusComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { earningsDucketValueForCategory, earningsStore } from '#base/context/earnings';
import { configInteger, systemStore } from '#base/context/system';
import { userStore } from '#base/context/user';

/** The default of `duckets.soft_limit`. */
const DUCKETS_SOFT_LIMIT_DEFAULT = 2147483647;

const ACTIVITY_POINT_TYPE_DUCKETS = 0;

export const requestIncomeRewardStatus = (send: Send) => send(new IncomeRewardStatusComposer({}));

/**
 * What `habboUI/open/vault` does: the purse's dot goes, the status is asked for, and a vault not up
 * is built fresh and centred. One that is up stays as it is.
 */
export const showEarnings = (send: Send) => {
    const { showingIndicator, setShowingIndicator, resetView, setViewCreated } = earningsStore.getState();

    if (showingIndicator) setShowingIndicator(false);

    requestIncomeRewardStatus(send);

    const { visibleWindows, showWindow } = systemStore.getState();

    if (visibleWindows.earnings) return;

    resetView();
    setViewCreated(true);
    showWindow('earnings');
};

/** The clicked button is disabled until the answer. */
const performEarningsClaim = (send: Send, elementName: string, rewardCategory: number) => {
    if (!systemStore.getState().visibleWindows.earnings) return;

    earningsStore.getState().setElementEnabled(elementName, false);

    send(new IncomeRewardClaimComposer({ rewardCategory }));
};

/**
 * For a category's claim button or `claim_all_btn` (`ALL_CATEGORIES`). If the duckets would take the
 * purse past `duckets.soft_limit`, the user confirms first; cancelling claims nothing.
 */
export const claimEarnings = (send: Send, elementName: string, rewardCategory: number) => {
    const { interpolate, showConfirm } = systemStore.getState();
    const newAmountOfDuckets = earningsDucketValueForCategory(earningsStore.getState().values, rewardCategory);
    const currentDuckets = userStore.getState().activityPoints[ACTIVITY_POINT_TYPE_DUCKETS] ?? 0;
    const softLimit = configInteger('duckets.soft_limit', DUCKETS_SOFT_LIMIT_DEFAULT);

    if ((newAmountOfDuckets > 0) && ((newAmountOfDuckets + currentDuckets) > softLimit)) {
        showConfirm(interpolate('${generic.alert.title}'), interpolate('${earning.exceeding_limit}'), () => performEarningsClaim(send, elementName, rewardCategory));

        return;
    }

    performEarningsClaim(send, elementName, rewardCategory);
};
