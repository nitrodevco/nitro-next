/**
 * A ban told to the player and the connection that ends right after it: the notice is the client's
 * own words or the server's, its end is on the player's own clock, and it is still there under the
 * logout alert. The packets' data, the store and the clock are stubbed.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loadSource } from '../../../../tools/load-source.mjs';

const NOW = Date.UTC(2026, 9, 1, 12);
const IN_AN_HOUR = new Date(NOW + 3600000).toLocaleString();
const TEXTS = { 'login.banned.until': 'You have been banned until', 'login.banned.reason': 'for this reason:' };

class ClockDate extends Date {
    static now() {
        return NOW;
    }
}

/** The simple alerts the packet raises. */
const alertsFor = (data) => {
    const alerts = [];
    const handlers = new Map();
    const packets = Object.fromEntries([ 'BanInfoMessage', 'InfoHotelClosedMessage', 'InfoHotelClosingMessage', 'LoginFailedHotelClosedMessage', 'MaintenanceStatusMessage', 'ModeratorCautionMessage', 'ModeratorMessage', 'UserBannedMessage' ].map(name => [ name, name ]));
    const { registerAlertDialogHandlers } = loadSource('nitro-react/src/handlers/notifications/registerAlertDialogHandlers', {
        '@nitrodevco/nitro-packets': packets,
        '#base/context/system': {
            configBoolean: () => false,
            systemStore: { getState: () => ({ showSimpleAlert: alert => alerts.push(alert) }) },
            translate: key => TEXTS[key] ?? key,
        },
        '../packetSubscriptions': loadSource('nitro-react/src/handlers/packetSubscriptions'),
    }, { Date: ClockDate });

    registerAlertDialogHandlers({ subscribe: (event, handler) => {
        handlers.set(event, handler);

        return () => handlers.delete(event);
    } });
    handlers.get('BanInfoMessage')(data);

    return alerts.map(alert => ({ ...alert }));
};

await test('the fields are read in the order the parser reads them', () => {
    const { BanInfoMessage } = loadSource('nitro-packets/src/incoming/Moderation/BanInfoMessage');
    const values = [ [ 'short', 7 ], [ 'string', 'spam' ], [ 'int', 3600 ], [ 'string', 'Until {expiryDate}' ] ];
    const next = (type) => {
        const [ expected, value ] = values.shift();

        assert.equal(type, expected);

        return value;
    };
    const data = new BanInfoMessage().parse({ readShort: () => next('short'), readInt: () => next('int'), readString: () => next('string') });

    assert.deepEqual({ ...data }, { target: 7, reason: 'spam', banExpirySeconds: 3600, localizedReason: 'Until {expiryDate}' });
    assert.equal(values.length, 0);
});

await test('with no text of the server\'s, the client\'s own over the end and the reason', () => {
    assert.deepEqual(alertsFor({ target: 0, reason: 'spam', banExpirySeconds: 3600, localizedReason: '' }), [ {
        caption: '',
        message: `<b>You have been banned until</b><br>${IN_AN_HOUR}<br><b>for this reason:</b><br>spam`,
    } ]);
});

await test('the server\'s text stands for all of it, the end put where it asks for it', () => {
    assert.equal(alertsFor({ target: 0, reason: 'spam', banExpirySeconds: 3600, localizedReason: 'Out until {expiryDate}: spam' })[0].message, `Out until ${IN_AN_HOUR}: spam`);
    assert.equal(alertsFor({ target: 0, reason: 'spam', banExpirySeconds: -1, localizedReason: 'Out for good{expiryDate}.' })[0].message, 'Out for good.');
});

/** What the connection ending closes, and the logout alert it shows, over the dialogs open then. */
const logOutOver = (dialogs) => {
    const closed = [];
    const alerts = [];
    const { showConnectionClosed } = loadSource('nitro-react/src/commands/system/connectionCommands', {
        '#base/context/client-errors': { reportRendererError: () => undefined },
        '#base/context/system': { systemStore: { getState: () => ({ dialogs, closeDialog: id => closed.push(id), getLocalizationValue: key => key, showAlert: (title, message, { modal }) => alerts.push({ title, modal }) }) } },
    });

    showConnectionClosed(10, 'STILL_BANNED');

    return { closed, alerts };
};

await test('the connection ending takes down a confirmation and leaves the notice, above the logout alert', () => {
    assert.deepEqual(logOutOver([ { id: 1, kind: 'simpleAlert' }, { id: 2, kind: 'confirm', modal: true }, { id: 3, kind: 'alert', modal: false } ]), {
        closed: [ 2 ],
        alerts: [ { title: 'disconnected.still_banned', modal: false } ],
    });
});

await test('with no modal alert open, the logout alert darkens the scene itself', () => {
    assert.equal(logOutOver([]).alerts[0].modal, true);
    assert.equal(logOutOver([ { id: 1, kind: 'alert', modal: false }, { id: 2, kind: 'confirm', modal: true } ]).alerts[0].modal, true);
});
