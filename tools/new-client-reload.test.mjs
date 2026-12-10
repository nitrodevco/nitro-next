/**
 * The disconnect a hotel sends when it starts speaking new packet ids, reason 122
 * (`commands/system/connectionCommands.ts`, Turbo's `docs/packet-ids.md`): the page loads again to
 * get the client built with them, once - a page that comes back as the old build is turned away
 * again within the minute, and then the alert is shown as for any other reason.
 *
 * Runs the real module with the store, the page and the clock stubbed.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { loadModule } from './load-source.mjs';

const page = () => {
    const stored = new Map();
    const alerts = [];
    let reloads = 0;
    let now = 1000000;
    const commands = loadModule(readFileSync(new URL('../packages/nitro-react/src/commands/system/connectionCommands.ts', import.meta.url), 'utf8'), {
        '#base/context/client-errors': { reportRendererError: () => undefined },
        '#base/context/system': { systemStore: { getState: () => ({ dialogs: [], closeDialog: () => undefined, getLocalizationValue: key => key, showAlert: title => alerts.push(title) }) } },
    }, {
        Number,
        String,
        Date: { now: () => now },
        window: { sessionStorage: { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value) }, location: { reload: () => reloads++ } },
    });

    return { commands, alerts, reloads: () => reloads, wait: ms => (now += ms) };
};

await test('reason 122 loads the page again instead of showing the alert', () => {
    const { commands, alerts, reloads } = page();

    commands.showConnectionClosed(122, 'INCOMPATIBLE_CLIENT_VERSION');

    assert.equal(reloads(), 1);
    assert.deepEqual(alerts, []);
});

await test('turned away again within the minute: the alert, not a loop', () => {
    const { commands, alerts, reloads, wait } = page();

    commands.showConnectionClosed(122, 'INCOMPATIBLE_CLIENT_VERSION');
    wait(5000);
    commands.showConnectionClosed(122, 'INCOMPATIBLE_CLIENT_VERSION');

    assert.equal(reloads(), 1);
    assert.deepEqual(alerts, [ 'disconnected.incompatible_client_version' ]);

    // The next rotation, later in the same tab, loads the page again.
    wait(60000);
    commands.showConnectionClosed(122, 'INCOMPATIBLE_CLIENT_VERSION');
    assert.equal(reloads(), 2);
});

await test('any other reason shows its alert and leaves the page as it is', () => {
    const { commands, alerts, reloads } = page();

    commands.showConnectionClosed(112, 'IDLE_CONNECTION');

    assert.equal(reloads(), 0);
    assert.deepEqual(alerts, [ 'disconnected.idle' ]);
});
