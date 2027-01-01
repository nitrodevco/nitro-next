/** The catalogue page a seasonal currency's purse indicator opens (`getSeasonalCurrencyPage`). */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getSeasonalCurrencyPage } from '../../src/utils/catalogSeasonalCurrency';

const SHARED = { 'seasonalcurrency.id.101': 'stars', 'seasonalcurrencyindicator.page': 'seasonal' };

void test('a currency with a page of its own opens it', () => {
    assert.equal(getSeasonalCurrencyPage({ ...SHARED, 'seasonalcurrency.stars.page': ' star_shop ' }, 101), 'star_shop');
});

void test('without one, or with a blank one, it opens the shared page', () => {
    assert.equal(getSeasonalCurrencyPage(SHARED, 101), 'seasonal');
    assert.equal(getSeasonalCurrencyPage({ ...SHARED, 'seasonalcurrency.stars.page': '  ' }, 101), 'seasonal');
    assert.equal(getSeasonalCurrencyPage({ ...SHARED, 'seasonalcurrency.stars.page': 'star_shop' }, 102), 'seasonal');
});

void test('a hotel that sets neither names no page', () => {
    assert.equal(getSeasonalCurrencyPage({}, 101), '');
});
