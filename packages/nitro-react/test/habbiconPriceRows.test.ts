/**
 * Build 128's habbicon price in two rows (`HabbiconPurchaseConfirmationView.updatePrice`,
 * `HabbiconRewardPanelView.refresh`, `HabbiconPopupController.configurePopup`): the credits row
 * when the price has credits or no activity points, the activity points row when it has activity
 * points, each amount `max(0, n)`, and the popup's icon column 4px past the wider amount shown. And
 * build 137's one line of them for the reward (`HabbiconRewardPanelView.refresh`).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { HABBICON_CONFIRMATION_PRICE, HABBICON_POPUP_PRICE, HABBICON_REWARD_PRICE, habbiconPopupPriceIconX, habbiconPriceBindings, habbiconPriceRows, placeHabbiconPriceGroups } from '../src/views/habbicons/habbiconPrice';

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

/** A row whose amount is as wide as `digits` at half the font size each, with a 16x16 icon. */
const priceGroup = (digits: number) => {
    const state = { groupX: 0, groupWidth: 0, amountY: 0, iconX: 0, iconY: 0, fontSize: 0 };

    return {
        state,
        windows: {
            group: { setX: (x: number) => void (state.groupX = x), setWidth: (width: number) => void (state.groupWidth = width) },
            amount: {
                get width() {
                    return Math.floor(digits * state.fontSize / 2);
                },
                height: 17,
                setY: (y: number) => void (state.amountY = y),
                setFontSize: (size: number) => void (state.fontSize = size),
            },
            icon: { width: 16, height: 16, setX: (x: number) => void (state.iconX = x), setY: (y: number) => void (state.iconY = y) },
        },
    };
};

void test('the reward\'s one row stands in the middle of its box at the layout\'s size', () => {
    const credits = priceGroup(3);

    placeHabbiconPriceGroups({ width: 112, height: 18 }, [ credits.windows ], 12);

    // 18 + 2 + 16 = 36 wide: (112 - 36) / 2 = 38 in.
    assert.deepEqual(credits.state, { groupX: 38, groupWidth: 36, amountY: 1, iconX: 20, iconY: 1, fontSize: 12 });
});

void test('the reward\'s two rows go side by side, 6 apart', () => {
    const credits = priceGroup(2);
    const points = priceGroup(3);

    placeHabbiconPriceGroups({ width: 112, height: 18 }, [ credits.windows, points.windows ], 12);

    // 30 + 6 + 36 = 72 wide: 20 in.
    assert.deepEqual([ credits.state.groupX, credits.state.groupWidth ], [ 20, 30 ]);
    assert.deepEqual([ points.state.groupX, points.state.groupWidth ], [ 56, 36 ]);
});

void test('a line wider than the box takes the largest size that fits, both amounts alike', () => {
    const credits = priceGroup(8);
    const points = priceGroup(8);

    // 42 of gaps and icons leave 70 for sixteen digits: 4 each, size 8.
    placeHabbiconPriceGroups({ width: 112, height: 18 }, [ credits.windows, points.windows ], 12);

    assert.equal(credits.state.fontSize, 8);
    assert.equal(points.state.fontSize, 8);
    assert.equal(points.state.groupX + points.state.groupWidth <= 112, true);
});
