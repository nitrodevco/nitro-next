/**
 * The paid name change of Habbo's build 116 (`UnknownClass_865deb`): its five packets on the wire
 * (the port's headers 7730 to 7732, the same id both ways), why a change is blocked, the price, when
 * a checked name is free, what the window enables and what a failure says (`utils/paidNameChange.ts`),
 * and the controller's life over the real slice and commands - the window opening on the user's
 * name, a check and the one answer it takes, the change with its confirmation and result, the
 * release with its confirmation and the list that ends it, and what closing the window keeps.
 *
 * Runs the real modules with the stores, the dialogs and the packets stubbed.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { createLoader, loadModule } from './load-source.mjs';

const loadFile = createLoader();
const load = (path, dependencies = {}) => loadModule(readFileSync(new URL(`../packages/${path}.ts`, import.meta.url), 'utf8'), (name) => {
    assert.ok(Object.hasOwn(dependencies, name), `Unexpected dependency: ${name}`);

    return dependencies[name];
}, { Math, Array, Object, Number, Map, Set, String });

/** What a module loaded in its own context handed back, as values of this one. */
const plain = value => JSON.parse(JSON.stringify(value));

const packets = new URL('../packages/nitro-packets/src/', import.meta.url);
const communication = new URL('../packages/nitro-api/src/communication/', import.meta.url);
const binary = new URL('../packages/nitro-api/src/utils/', import.meta.url);
const external = { '@nitrodevco/nitro-api': {} };
const { IncomingHeader } = loadFile(new URL('IncomingHeader.ts', packets), external);
const { OutgoingHeader } = loadFile(new URL('OutgoingHeader.ts', packets), external);
const { PaidNameChangeOfferMessage } = loadFile(new URL('incoming/Avatar/PaidNameChangeOfferMessage.ts', packets), external);
const { ReservedNamesMessage } = loadFile(new URL('incoming/Avatar/ReservedNamesMessage.ts', packets), external);
const { PaidNameChangeResultMessage } = loadFile(new URL('incoming/Avatar/PaidNameChangeResultMessage.ts', packets), external);
const { ReleaseReservedNameComposer } = loadFile(new URL('outgoing/Avatar/ReleaseReservedNameComposer.ts', packets), external);
const { PurchaseNameChangeComposer } = loadFile(new URL('outgoing/Avatar/PurchaseNameChangeComposer.ts', packets), external);
const { EvaWireDataWrapper } = loadFile(new URL('EvaWireDataWrapper.ts', communication), external);
const { BinaryReader } = loadFile(new URL('BinaryReader.ts', binary), external, { TextDecoder });

/** The body of a packet as the server writes it - big-endian ints and shorts, a string as its byte length then its UTF-8, a boolean as one byte - read by the client's own wrapper. */
const wire = (hex, header) => new EvaWireDataWrapper(header, new BinaryReader(Uint8Array.from(Buffer.from(hex.replace(/\s+/g, ''), 'hex')).buffer));

await test('the five packets have the port\'s own headers, the same id both ways', () => {
    assert.equal(IncomingHeader.PaidNameChangeOfferMessage, 7730);
    assert.equal(IncomingHeader.ReservedNamesMessage, 7731);
    assert.equal(OutgoingHeader.ReleaseReservedNameComposer, 7731);
    assert.equal(OutgoingHeader.PurchaseNameChangeComposer, 7732);
    assert.equal(IncomingHeader.PaidNameChangeResultMessage, 7732);
});

await test('the offer is five ints and a boolean: cooldown, reserved names limit, credits, activity points, their type, banned', () => {
    const wrapper = wire('00000002 00000003 00000032 0000000a 00000005 01', IncomingHeader.PaidNameChangeOfferMessage);

    assert.deepEqual(plain(new PaidNameChangeOfferMessage().parse(wrapper)), {
        offer: { cooldownDays: 2, reservedNamesLimit: 3, credits: 50, activityPoints: 10, activityPointType: 5, banned: true },
    });
    assert.equal(wrapper.bytesAvailable, false);
});

await test('the reserved names are a count, then each one\'s id and name', () => {
    const wrapper = wire('00000002 0000000b 0003 426f62 0000000c 0004 c3a96c65', IncomingHeader.ReservedNamesMessage);

    assert.deepEqual(plain(new ReservedNamesMessage().parse(wrapper)), { reservedNames: [ { id: 11, name: 'Bob' }, { id: 12, name: 'éle' } ] });
    assert.equal(wrapper.bytesAvailable, false);

    assert.deepEqual(plain(new ReservedNamesMessage().parse(wire('00000000', IncomingHeader.ReservedNamesMessage))), { reservedNames: [] });
});

await test('a change\'s result is a short, then the name when bytes remain', () => {
    const named = wire('0001 0003 4e6577', IncomingHeader.PaidNameChangeResultMessage);

    assert.deepEqual(plain(new PaidNameChangeResultMessage().parse(named)), { result: 1, name: 'New' });
    assert.equal(named.bytesAvailable, false);

    assert.deepEqual(plain(new PaidNameChangeResultMessage().parse(wire('0003', IncomingHeader.PaidNameChangeResultMessage))), { result: 3, name: '' });
});

await test('a release sends the reserved name\'s id, a change the name', () => {
    assert.deepEqual(plain(new ReleaseReservedNameComposer({ reservedNameId: 11 }).compose()), [ 11 ]);
    assert.deepEqual(plain(new PurchaseNameChangeComposer({ name: 'New' }).compose()), [ 'New' ]);
});

const utils = load('nitro-react/src/utils/paidNameChange');

/** Build 116's English for every key, but for the two the hotel has here. */
const TEXTS = { 'purse.coins': 'Credits', 'tooltip.diamonds': 'Diamonds' };
const localize = (key, fallback) => TEXTS[key] ?? fallback;

const OFFER = { cooldownDays: 0, reservedNamesLimit: 3, credits: 50, activityPoints: 10, activityPointType: 5, banned: false };

await test('a change is blocked by the first that applies: no offer, banned, a cooldown, no club, the reserved names limit', () => {
    const reason = (offer, hasClub = true, reserved = 0) => utils.paidNameChangeBlockReason(offer, hasClub, reserved, localize);

    assert.equal(reason(null, false), 'Username changes are unavailable.');
    assert.equal(reason({ ...OFFER, banned: true, cooldownDays: 4 }, false, 9), 'Your account cannot change its username.');
    assert.equal(reason({ ...OFFER, cooldownDays: 4 }, false, 9), 'You can change your username in 4 day(s).');
    assert.equal(reason(OFFER, false, 9), 'You need Habbo Club to change your username.');
    assert.equal(reason(OFFER, true, 3), 'Release a reserved name before changing your username.');
    assert.equal(reason(OFFER, true, 2), '');
    // A limit of 0 is none.
    assert.equal(reason({ ...OFFER, reservedNamesLimit: 0 }, true, 99), '');
});

await test('the price: credits and activity points by the catalogue\'s name, else diamonds or points, joined, or free', () => {
    const price = (offer, name = '') => utils.paidNameChangePrice(offer, name, localize);

    assert.equal(price(OFFER, 'Diamonds'), '50 Credits + 10 Diamonds');
    assert.equal(price({ ...OFFER, credits: 0 }), '10 diamonds');
    assert.equal(price({ ...OFFER, credits: 0, activityPointType: 0 }), '10 points');
    assert.equal(price({ ...OFFER, activityPoints: 0 }), '50 Credits');
    assert.equal(price({ ...OFFER, credits: 0, activityPoints: 0 }), 'Free');
    assert.equal(price(null), '');
});

await test('a checked name is free by the server\'s 0, as one of the user\'s reserved names, or as the own name in other case', () => {
    const reserved = [ { id: 11, name: 'Bob' } ];
    const free = (resultCode, name) => utils.isPaidNameChangeNameFree(resultCode, name, reserved, 'Alice');

    assert.equal(free(0, 'Carl'), true);
    assert.equal(free(6, 'Carl'), false);
    assert.equal(free(6, 'Bob'), true);
    // A reserved name counts only as it is spelled.
    assert.equal(free(6, 'BOB'), false);
    assert.equal(free(6, 'ALICE'), true);
    assert.equal(free(6, 'Alice'), false);
});

await test('what refresh enables: nothing while busy, the name and check while unblocked, confirm once checked, release with a name', () => {
    const controls = (kind, blocked = false, reserved = 0, length = 5) => plain(utils.paidNameChangeControls(kind, blocked, reserved, length, 3));

    assert.deepEqual(controls('idle'), { nameEnabled: true, checked: false, checkEnabled: true, releaseEnabled: false });
    assert.deepEqual(controls('idle', false, 0, 2), { nameEnabled: true, checked: false, checkEnabled: false, releaseEnabled: false });
    assert.deepEqual(controls('checked', false, 1), { nameEnabled: true, checked: true, checkEnabled: false, releaseEnabled: true });
    assert.deepEqual(controls('idle', true, 1), { nameEnabled: false, checked: false, checkEnabled: false, releaseEnabled: true });
    assert.deepEqual(controls('checked', true, 1), { nameEnabled: false, checked: false, checkEnabled: false, releaseEnabled: true });

    for (const kind of [ 'checking', 'purchasing', 'releasing' ]) assert.deepEqual(controls(kind, false, 1), { nameEnabled: false, checked: false, checkEnabled: false, releaseEnabled: false }, kind);
});

await test('a failed change: a name in use or reserved is unavailable, anything else failed', () => {
    assert.equal(utils.paidNameChangeFailureText(3, localize), 'This username is unavailable. Try another.');
    assert.equal(utils.paidNameChangeFailureText(4, localize), 'This username is unavailable. Try another.');

    for (const result of [ 2, 5, 6, 9 ]) assert.equal(utils.paidNameChangeFailureText(result, localize), 'Your username could not be changed.', String(result));
});

/** A user store on the real slice, and the commands over it: Alice (7), in Habbo Club, with the window closed. */
const world = ({ offer = OFFER, clubLevel = 2, reserved = [] } = {}) => {
    const slice = load('nitro-react/src/context/user/store/UserPaidNameChangeSlice');
    const state = { name: 'Alice', userId: 7, clubLevel };
    const set = update => Object.assign(state, (typeof update === 'function') ? update(state) : update);

    Object.assign(state, slice.createUserPaidNameChangeSlice(set));

    if (offer) state.setPaidNameChangeOffer(offer);
    state.setReservedNames(reserved);

    const log = { sent: [], confirms: [], closedDialogs: [], front: [] };
    const system = { visibleWindows: {} };
    const config = { 'activitypoint.name.5': 'tooltip.diamonds' };
    const composer = name => class {
        constructor(params) {
            this.name = name;
            this.params = params;
        }
    };

    const commands = load('nitro-react/src/commands/user/paidNameChangeCommands', {
        '@nitrodevco/nitro-api': { ClubLevelEnum: { None: 0, Club: 1, Vip: 2 } },
        '@nitrodevco/nitro-packets': {
            CheckUserNameComposer: composer('CheckUserName'),
            GetExtendedProfileComposer: composer('GetExtendedProfile'),
            InfoRetrieveComposer: composer('InfoRetrieve'),
            PurchaseNameChangeComposer: composer('PurchaseNameChange'),
            ReleaseReservedNameComposer: composer('ReleaseReservedName'),
        },
        '#base/context/communication': {},
        '#base/context/system': {
            configInteger: (key, fallback) => config[key] ?? fallback,
            configString: key => config[key] ?? '',
            systemStore: {
                getState: () => ({
                    visibleWindows: system.visibleWindows,
                    showWindow: (name) => {
                        system.visibleWindows = { ...system.visibleWindows, [name]: {} };
                    },
                    hideWindow: (name) => {
                        const visible = { ...system.visibleWindows };

                        delete visible[name];
                        system.visibleWindows = visible;
                    },
                    bringWindowToFront: id => log.front.push(id),
                    showConfirm: (title, message, onConfirm, options) => {
                        log.confirms.push({ title, message, onConfirm, options });

                        return log.confirms.length;
                    },
                    closeDialog: id => log.closedDialogs.push(id),
                }),
            },
            translate: localize,
        },
        '#base/context/user': { PAID_NAME_CHANGE_FRAME_ID: slice.PAID_NAME_CHANGE_FRAME_ID, userStore: { getState: () => state } },
        '#base/utils': utils,
    });

    const send = packet => log.sent.push(packet.params && Object.keys(packet.params).length ? `${packet.name}:${JSON.stringify(packet.params)}` : packet.name);

    /** The confirmation last put up is answered: `ok` runs its ok, then it closes. */
    const answer = (ok) => {
        const confirm = log.confirms.at(-1);

        if (ok) confirm.onConfirm();
        confirm.options.onClose(ok ? 'WE_OK' : 'WE_CANCEL');
    };

    /** The window opened, a name typed and checked, and the server's answer for it. */
    const checked = (name, resultCode = 0) => {
        commands.openPaidNameChange();
        commands.editPaidNameChangeName(name);
        commands.checkPaidNameChangeName(send);
        commands.onPaidNameChangeNameChecked(resultCode, name.trim());
    };

    return { state, log, system, config, commands, send, answer, checked };
};

const AVAILABLE = 'This username is available.';
const INVALID = 'This username is unavailable. Try another.';

await test('the window opens on the user\'s name, with or without an offer, and comes to the front when it is up', () => {
    const { state, log, system, commands } = world({ offer: null });

    commands.openPaidNameChange();
    assert.ok(system.visibleWindows.paid_name_change);
    assert.equal(state.paidNameChangeInput, 'Alice');

    commands.editPaidNameChangeName('Alicia');
    commands.openPaidNameChange();
    assert.deepEqual(log.front, [ 'paid_name_change' ]);
    assert.equal(state.paidNameChangeInput, 'Alicia');

    // Without an offer nothing is checked.
    commands.checkPaidNameChangeName(() => assert.fail('sent'));
});

await test('a check: refused while blocked or short, the own name only says so, else the trimmed name is asked about', () => {
    const blocked = world({ clubLevel: 0 });

    blocked.commands.openPaidNameChange();
    blocked.commands.editPaidNameChangeName('Bobby');
    blocked.commands.checkPaidNameChangeName(blocked.send);
    assert.deepEqual(blocked.log.sent, []);

    const { state, log, config, commands, send } = world();

    commands.openPaidNameChange();
    commands.checkPaidNameChangeName(send);
    assert.equal(state.paidNameChangeMessage, 'This is your current username.');
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });

    commands.editPaidNameChangeName(' Bo ');
    commands.checkPaidNameChangeName(send);
    // `register.name.min_length` lowers the limit.
    config['register.name.min_length'] = 2;
    commands.checkPaidNameChangeName(send);
    assert.deepEqual(log.sent, [ 'CheckUserName:{"name":"Bo"}' ]);

    commands.editPaidNameChangeName('  Bobby ');
    assert.equal(state.paidNameChangeState.kind, 'checking', 'typing while a check is out does not drop it');
    assert.equal(state.paidNameChangeMessage, '');
});

await test('only the answer for the name being checked counts, case aside, and takes its spelling', () => {
    const { state, log, commands, send } = world();

    commands.openPaidNameChange();
    commands.editPaidNameChangeName('  Bobby ');
    commands.checkPaidNameChangeName(send);
    assert.deepEqual(log.sent, [ 'CheckUserName:{"name":"Bobby"}' ]);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'checking', name: 'Bobby' });
    assert.equal(state.paidNameChangeMessage, 'Checking username…');

    // Nothing else is asked while it is out, and another name's answer is not this one.
    commands.checkPaidNameChangeName(send);
    commands.onPaidNameChangeNameChecked(0, 'Carl');
    assert.equal(log.sent.length, 1);
    assert.equal(state.paidNameChangeState.kind, 'checking');

    commands.onPaidNameChangeNameChecked(0, 'BOBBY');
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'checked', name: 'BOBBY' });
    assert.equal(state.paidNameChangeInput, 'BOBBY');
    assert.equal(state.paidNameChangeMessage, AVAILABLE);

    // A second answer finds nothing being checked.
    commands.onPaidNameChangeNameChecked(6, 'BOBBY');
    assert.equal(state.paidNameChangeState.kind, 'checked');

    // Editing the field drops the check and the message.
    commands.editPaidNameChangeName('BOBBYS');
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });
    assert.equal(state.paidNameChangeMessage, '');
});

await test('a name the server refuses is unavailable, the field kept; one answered after the window closed is not checked', () => {
    const { state, system, commands } = world({ reserved: [ { id: 11, name: 'Bob' } ] });

    commands.openPaidNameChange();
    commands.editPaidNameChangeName('Zed');
    commands.checkPaidNameChangeName(() => {});
    commands.onPaidNameChangeNameChecked(6, 'zed');
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });
    assert.equal(state.paidNameChangeInput, 'Zed');
    assert.equal(state.paidNameChangeMessage, INVALID);

    // One of the user's reserved names is theirs to take back, whatever the server said.
    commands.editPaidNameChangeName('bob');
    commands.checkPaidNameChangeName(() => {});
    commands.onPaidNameChangeNameChecked(6, 'Bob');
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'checked', name: 'Bob' });

    commands.editPaidNameChangeName('ALICE');
    commands.checkPaidNameChangeName(() => {});
    commands.closePaidNameChange();
    assert.ok(!system.visibleWindows.paid_name_change);
    commands.onPaidNameChangeNameChecked(6, 'alice');
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });
    assert.equal(state.paidNameChangeInput, 'ALICE', 'the closed window\'s field keeps its spelling');
    assert.equal(state.paidNameChangeMessage, AVAILABLE);
});

await test('a change: the checked name with its price confirmed, one confirmation at a time, sent on its OK', () => {
    const { state, log, commands, send, answer, checked } = world();

    checked('Bobby');
    commands.confirmPaidNameChange(send);
    commands.confirmPaidNameChange(send);
    assert.deepEqual(log.confirms.map(confirm => [ confirm.title, confirm.message, confirm.options.modal ]), [ [ 'Change username', 'Change your username to Bobby for 50 Credits + 10 Diamonds?', true ] ]);

    answer(false);
    assert.deepEqual(log.sent, [ 'CheckUserName:{"name":"Bobby"}' ]);
    assert.equal(state.paidNameChangeState.kind, 'checked');

    commands.confirmPaidNameChange(send);
    answer(true);
    assert.deepEqual(log.sent.slice(1), [ 'PurchaseNameChange:{"name":"Bobby"}' ]);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'purchasing' });
    assert.equal(state.paidNameChangeMessage, 'Changing username…');

    // Nothing is checked or confirmed while it is out.
    commands.checkPaidNameChangeName(send);
    commands.confirmPaidNameChange(send);
    assert.equal(log.sent.length, 2);
    assert.equal(log.confirms.length, 2);
});

await test('a check dropped while its confirmation is up sends nothing on OK', () => {
    const { log, commands, send, answer, checked } = world();

    checked('Bobby');
    commands.confirmPaidNameChange(send);
    commands.editPaidNameChangeName('Bobb');
    answer(true);
    assert.deepEqual(log.sent, [ 'CheckUserName:{"name":"Bobby"}' ]);
});

await test('a success closes the window and asks for the user object and the own profile; a failure says why', () => {
    const { state, log, system, commands, send, answer, checked } = world();

    for (const [ result, message ] of [ [ 3, INVALID ], [ 4, INVALID ], [ 5, 'Your username could not be changed.' ], [ 9, 'Your username could not be changed.' ] ]) {
        checked('Bobby');
        commands.confirmPaidNameChange(send);
        answer(true);
        commands.onPaidNameChangeResult(send, result);
        assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' }, String(result));
        assert.equal(state.paidNameChangeMessage, message, String(result));
        assert.ok(system.visibleWindows.paid_name_change);
    }

    checked('Bobby');
    commands.confirmPaidNameChange(send);
    answer(true);
    log.sent.length = 0;
    commands.onPaidNameChangeResult(send, 1);
    assert.ok(!system.visibleWindows.paid_name_change);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });
    assert.equal(state.paidNameChangeMessage, '');
    assert.deepEqual(log.sent, [ 'InfoRetrieve', 'GetExtendedProfile:{"userId":7,"openProfile":false}' ]);

    // A result for no change under way is not the window's.
    commands.onPaidNameChangeResult(send, 1);
    assert.equal(log.sent.length, 2);
});

await test('closing takes the confirmation and a check with it, keeps the message, and still hears a change under way', () => {
    const { state, log, system, commands, send, answer, checked } = world();

    checked('Bobby');
    commands.confirmPaidNameChange(send);
    commands.closePaidNameChange();
    assert.deepEqual(log.closedDialogs, [ 1 ]);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });
    assert.equal(state.paidNameChangeMessage, AVAILABLE);

    // The next opening starts on the user's name again, under the message the last one left.
    commands.openPaidNameChange();
    assert.equal(state.paidNameChangeInput, 'Alice');
    assert.equal(state.paidNameChangeMessage, AVAILABLE);

    commands.editPaidNameChangeName('Bobby');
    commands.checkPaidNameChangeName(send);
    commands.onPaidNameChangeNameChecked(0, 'Bobby');
    commands.confirmPaidNameChange(send);
    answer(true);
    commands.closePaidNameChange();
    assert.deepEqual(log.closedDialogs, [ 1 ], 'no confirmation up to close');
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'purchasing' });

    commands.onPaidNameChangeResult(send, 1);
    assert.ok(!system.visibleWindows.paid_name_change);
    assert.deepEqual(log.sent.slice(-2), [ 'InfoRetrieve', 'GetExtendedProfile:{"userId":7,"openProfile":false}' ]);
});

await test('a release: the reserved name shown, confirmed and sent by its id; the next list ends it', () => {
    const reserved = [ { id: 11, name: 'Bob' }, { id: 12, name: 'Carl' } ];
    const { state, log, commands, send, answer } = world({ reserved });

    commands.openPaidNameChange();
    // "No reserved names" shown: nothing to release.
    commands.releaseReservedName(send, undefined);
    assert.deepEqual(log.confirms, []);

    commands.releaseReservedName(send, state.reservedNames[1]);
    assert.deepEqual(log.confirms.map(confirm => [ confirm.title, confirm.message ]), [ [ 'Change username', 'Release Carl? Another Habbo will be able to use it.' ] ]);

    answer(true);
    assert.deepEqual(log.sent, [ 'ReleaseReservedName:{"reservedNameId":12}' ]);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'releasing' });

    // Nothing is checked or released while it is out.
    commands.editPaidNameChangeName('Bobby');
    commands.checkPaidNameChangeName(send);
    commands.releaseReservedName(send, state.reservedNames[0]);
    assert.equal(log.sent.length, 1);
    assert.equal(log.confirms.length, 1);

    commands.onReservedNames([ { id: 11, name: 'Bob' } ]);
    assert.deepEqual(plain(state.reservedNames), [ { id: 11, name: 'Bob' } ]);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });
});

await test('a release confirmed for a name the list no longer holds sends nothing; a list leaves a check alone', () => {
    const { state, log, commands, send, answer, checked } = world({ reserved: [ { id: 11, name: 'Bob' } ] });

    commands.openPaidNameChange();
    commands.releaseReservedName(send, state.reservedNames[0]);
    commands.onReservedNames([ { id: 11, name: 'Bob' } ]);
    answer(true);
    assert.deepEqual(log.sent, []);

    checked('Bobby');
    commands.onReservedNames([]);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'checked', name: 'Bobby' });
});
