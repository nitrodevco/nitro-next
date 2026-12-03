/**
 * Build 128's habbicon price in two rows (`HabbiconPurchaseConfirmationView.updatePrice`,
 * `HabbiconRewardPanelView.refresh`, `HabbiconPopupController.configurePopup`): the credits row
 * when the price has credits or no activity points, the activity points row when it has activity
 * points, each amount `max(0, n)`, and the popup's icon column 4px past the wider amount shown.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { HABBICON_CONFIRMATION_PRICE, HABBICON_POPUP_PRICE, HABBICON_REWARD_PRICE, habbiconPopupPriceIconX, habbiconPriceBindings, habbiconPriceRows } from '../src/views/habbicons/habbiconPrice';

void test('a credits price shows only the credits row', () => {
    assert.deepEqual(habbiconPriceRows(25, 0), { showsCredits: true, credits: '25', showsActivityPoints: false, activityPoints: '0' });
});

void test('an activity points price shows only the activity points row', () => {
    assert.deepEqual(habbiconPriceRows(0, 40), { showsCredits: false, credits: '0', showsActivityPoints: true, activityPoints: '40' });
});

void test('a price of both shows both rows, each with its own amount', () => {
    assert.deepEqual(habbiconPriceRows(10, 5), { showsCredits: true, credits: '10', showsActivityPoints: true, activityPoints: '5' });
});

void test('a price of neither reads 0 credits', () => {
    assert.deepEqual(habbiconPriceRows(0, 0), { showsCredits: true, credits: '0', showsActivityPoints: false, activityPoints: '0' });
    assert.deepEqual(habbiconPriceRows(-3, -1), { showsCredits: true, credits: '0', showsActivityPoints: false, activityPoints: '0' });
});

void test('the bindings fill each layout\'s rows and give the activity points icon its style', () => {
    assert.deepEqual(habbiconPriceBindings(HABBICON_CONFIRMATION_PRICE, 0, 15, 41), {
        price_credits_row: { visible: false },
        price_amount: { caption: '0' },
        price_activity_points_row: { visible: true },
        price_activity_points_amount: { caption: '15' },
        price_activity_points_icon: { style: '41' },
    });

    const reward = habbiconPriceBindings(HABBICON_REWARD_PRICE, 120, 0, 42);

    assert.deepEqual(reward.reward_buy_credits_row, { visible: true });
    assert.deepEqual(reward.reward_buy_price, { caption: '120' });
    assert.deepEqual(reward.reward_buy_activity_points_row, { visible: false });
    assert.deepEqual(reward.reward_buy_activity_points_icon, { style: '42' });

    const popup = habbiconPriceBindings(HABBICON_POPUP_PRICE, 3, 7, 54);

    assert.deepEqual(popup.habbicon_popup_price, { caption: '3' });
    assert.deepEqual(popup.habbicon_popup_activity_points, { caption: '7' });
    assert.deepEqual(popup.habbicon_popup_activity_points_icon, { style: '54' });
});

void test('the credits icon keeps its layout\'s style', () => {
    const bindings = habbiconPriceBindings(HABBICON_CONFIRMATION_PRICE, 10, 5, 41);

    assert.equal(bindings[HABBICON_CONFIRMATION_PRICE.creditsIcon], undefined);
});

void test('the popup\'s icons sit 4px past the wider amount that shows', () => {
    assert.equal(habbiconPopupPriceIconX(habbiconPriceRows(10, 5), 14, 9), 18);
    assert.equal(habbiconPopupPriceIconX(habbiconPriceRows(10, 500), 14, 22), 26);
    // A hidden row's amount does not count, however wide it was left.
    assert.equal(habbiconPopupPriceIconX(habbiconPriceRows(0, 5), 30, 9), 13);
    assert.equal(habbiconPopupPriceIconX(habbiconPriceRows(10, 0), 14, 30), 18);
});
