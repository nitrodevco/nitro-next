/** `TradingConfirmation` starts the countdown of a running trade only. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loadSource } from '../../../../tools/load-source.mjs';

const COUNTDOWN = 3;

const confirm = (tradingActive) => {
    const calls = [];
    const handlers = new Map();
    const TradingConfirmationEventMessage = Symbol('TradingConfirmation');
    const state = { tradingActive, setTradingState: value => calls.push(value) };
    const { registerInventoryTradingHandlers } = loadSource('nitro-react/src/handlers/inventory/registerInventoryTradingHandlers', {
        '@nitrodevco/nitro-api': {},
        '@nitrodevco/nitro-packets': { TradingConfirmationEventMessage },
        '#base/commands': { startTradingConfirmCountdown: () => calls.push('countdown') },
        '#base/context/communication': {},
        '#base/context/inventory': { INVENTORY_TRADING_STATE_COUNTDOWN: COUNTDOWN, inventoryStore: { getState: () => state } },
        '#base/context/room': {},
        '#base/context/system': {},
        '#base/context/user': {},
        '#base/utils': {},
        '../packetSubscriptions': { on: (message, handler) => handlers.set(message, handler), subscribeAll: () => undefined },
    });

    registerInventoryTradingHandlers({});
    handlers.get(TradingConfirmationEventMessage)({});

    return calls;
};

await test('a running trade counts down', () => {
    assert.deepEqual(confirm(true), [ COUNTDOWN, 'countdown' ]);
});

await test('a confirmation after the trade has stopped does nothing', () => {
    assert.deepEqual(confirm(false), []);
});
