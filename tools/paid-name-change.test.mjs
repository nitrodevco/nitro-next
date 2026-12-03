/**
 * The paid name change of Habbo's build 128 (`_unmatched/UnknownClass_b2d590`): its five packets on
 * the wire, unchanged from build 116 (the port's headers 7730 to 7732, the same id both ways), and
 * the controller's life over the real slice and commands (`paidNameChangeCommands`) - the window
 * opening empty on the name form and watching the user store until it closes, a check refused while
 * a change is blocked and the one answer it takes (a reserved name or the own name in other case
 * available, a change not allowed never), the change with its one confirmation, checked again on its
 * OK, and its result, the release by id with its confirmation and the list that ends it, and what
 * closing keeps.
 *
 * What a change requires and when an answer makes a name available are
 * `packages/nitro-react/test/paidNameChange.test.ts`'s; "Currently <name>" over the field is the
 * view's (`PaidNameChangeView`).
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

/**
 * The hotel's texts: its own for the own name, the parameter filled, and the catalogue's name for
 * diamonds; one that comes back as its own placeholder, for which build 128's English shows, as it
 * does for every key the hotel lacks.
 */
const TEXTS = {
    'hotel_merge.name_change.current': 'You are already called %name%.',
    'tooltip.diamonds': 'diamonds',
    'achievements.activitypoint.5': '${achievements.activitypoint.5}',
};

/** `getLocalizationValue`: the hotel's text for the key, else the fallback, its parameters filled. */
const translate = (key, fallback, parameters = {}) => (TEXTS[key] ?? fallback).replace(/%(\w+)%/g, (match, parameter) => parameters[parameter] ?? match);

/** 50 credits and 10 diamonds, three reserved names at most, no cooldown. */
const OFFER = { cooldownDays: 0, reservedNamesLimit: 3, credits: 50, activityPoints: 10, activityPointType: 5, banned: false };
const BOB = { id: 11, name: 'Bob' };
const CARL = { id: 12, name: 'Carl' };
const DAVE = { id: 13, name: 'Dave' };

const CHECKING = 'Checking username…';
const AVAILABLE = name => `Habbo name ${name} is free, so you can get it.`;
const IN_USE = 'Sorry, the name you picked is already in use.';
const NOT_ALLOWED = 'The hotel does not allow a username change on this account.';
const WENT_WRONG = 'Something went wrong when changing your name. Please try again later. You didn\'t lose any credits or diamonds.';
const PROCESSING = 'Processing purchase';
const TITLE = 'Change your name';

/**
 * A user store on the real slice, and the commands over it: Alice (7), in Habbo Club, with 100
 * credits and 20 of each activity point, the offer and the reserved names arrived (`reserved: null`
 * for a list still to come), and the window closed.
 */
const world = ({ offer = OFFER, reserved = [], clubLevel = 1, credits = 100, activityPoints = { 0: 20, 5: 20 }, config = {} } = {}) => {
    const slice = load('nitro-react/src/context/user/store/UserPaidNameChangeSlice');
    const listeners = new Set();
    const state = { name: 'Alice', userId: 7, clubLevel, credits, activityPoints };

    /** zustand's `setState`: the update merged in, then every listener told. */
    const set = (update) => {
        Object.assign(state, (typeof update === 'function') ? update(state) : update);

        for (const listener of [ ...listeners ]) listener();
    };

    Object.assign(state, slice.createUserPaidNameChangeSlice(set));

    if (offer) state.setPaidNameChangeOffer(offer);

    if (reserved) state.setReservedNames([ ...reserved ]);

    const log = { sent: [], confirms: [], closed: [], front: [] };
    const system = { visibleWindows: {} };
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
                    localizations: TEXTS,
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
                        const id = log.confirms.length + 1;

                        log.confirms.push({ id, title, message, onConfirm, options, up: true });

                        return id;
                    },
                    closeDialog: (id) => {
                        log.closed.push(id);
                        log.confirms[id - 1].up = false;
                    },
                }),
            },
            translate,
        },
        '#base/context/user': {
            getPaidNameChangeRequirements: slice.getPaidNameChangeRequirements,
            isPaidNameChangeNameAvailable: slice.isPaidNameChangeNameAvailable,
            PAID_NAME_CHANGE_CHECK_RESULT: slice.PAID_NAME_CHANGE_CHECK_RESULT,
            PAID_NAME_CHANGE_FRAME_ID: slice.PAID_NAME_CHANGE_FRAME_ID,
            userStore: {
                getState: () => state,
                subscribe: (listener) => {
                    listeners.add(listener);

                    return () => listeners.delete(listener);
                },
            },
        },
        '#base/utils': utils,
    });

    const send = packet => log.sent.push(Object.keys(packet.params).length ? `${packet.name}:${JSON.stringify(packet.params)}` : packet.name);

    /** What the confirmations up say: their title, their message and whether they are modal. */
    const confirmsUp = () => log.confirms.filter(confirm => confirm.up).map(confirm => [ confirm.title, confirm.message, confirm.options.modal ]);

    /** The confirmation last put up, answered as `SystemDialogsView` answers it: taken down, its OK run on `ok`, then its close. */
    const answer = (ok) => {
        const confirm = log.confirms.at(-1);

        assert.ok(confirm?.up, 'a confirmation is up');
        confirm.up = false;

        if (ok) confirm.onConfirm();
        confirm.options.onClose(ok ? 'WE_OK' : 'WE_CANCEL');
    };

    /** The window opened (or brought to the front), a name typed and checked, and the server's answer for it. */
    const checked = (name, resultCode = 0) => {
        commands.openPaidNameChange();
        commands.editPaidNameChangeName(name);
        commands.checkPaidNameChangeName(send);
        commands.onPaidNameChangeNameChecked(resultCode, name.trim());
    };

    return { state, set, listeners, log, system, config, commands, send, confirmsUp, answer, checked };
};

await test('the window opens empty on the name form, with or without an offer, comes to the front when up, and watches the user store until it closes', () => {
    const { state, listeners, log, system, commands } = world({ offer: null });

    commands.openPaidNameChange();
    assert.ok(system.visibleWindows.paid_name_change);
    assert.equal(state.paidNameChangeInput, '');
    assert.equal(state.paidNameChangeReservations, false);
    assert.equal(listeners.size, 1);

    // Without an offer a change is unavailable: nothing is checked.
    commands.editPaidNameChangeName('Alicia');
    commands.checkPaidNameChangeName(() => assert.fail('sent'));

    // Up already, it only comes to the front, the field and the face as they were.
    commands.showPaidNameChangeReservations(true);
    commands.openPaidNameChange();
    assert.deepEqual(log.front, [ 'paid_name_change' ]);
    assert.equal(state.paidNameChangeInput, 'Alicia');
    assert.equal(state.paidNameChangeReservations, true);
    assert.equal(listeners.size, 1);

    commands.closePaidNameChange();
    assert.ok(!system.visibleWindows.paid_name_change);
    assert.equal(state.paidNameChangeReservations, false);
    assert.equal(listeners.size, 0);

    // The next opening starts empty again.
    commands.openPaidNameChange();
    assert.equal(state.paidNameChangeInput, '');
    assert.equal(listeners.size, 1);
});

await test('a check is refused while the store blocks a change - no offer, banned, the reserved names to come, a cooldown, no club, the price unpaid, the slots full - and asked once nothing does', () => {
    const blocked = {
        'no offer': { offer: null },
        banned: { offer: { ...OFFER, banned: true } },
        'the reserved names to come': { reserved: null },
        'a cooldown': { offer: { ...OFFER, cooldownDays: 2 } },
        'no club': { clubLevel: 0 },
        'the credits short': { credits: 49 },
        'the diamonds short': { activityPoints: { 0: 99, 5: 9 } },
        'the slots full': { reserved: [ BOB, CARL, DAVE ] },
    };

    for (const [ why, options ] of Object.entries(blocked)) {
        const { state, log, commands, send } = world(options);

        commands.openPaidNameChange();
        commands.editPaidNameChangeName('Bobby');
        commands.checkPaidNameChangeName(send);
        assert.deepEqual(log.sent, [], why);
        assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' }, why);
    }

    // VIP is club, the purse exactly the price, one slot left.
    const { state, log, commands, send } = world({ clubLevel: 2, credits: 50, activityPoints: { 5: 10 }, reserved: [ BOB, CARL ] });

    commands.openPaidNameChange();
    commands.editPaidNameChangeName('Bobby');
    commands.checkPaidNameChangeName(send);
    assert.deepEqual(log.sent, [ 'CheckUserName:{"name":"Bobby"}' ]);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'checking', name: 'Bobby' });
});

await test('a check: the trimmed name, at least register.name.min_length long, asked about once; the own name exactly only says so', () => {
    const { state, log, config, commands, send } = world();

    commands.openPaidNameChange();
    commands.editPaidNameChangeName(' Bo ');
    commands.checkPaidNameChangeName(send);
    assert.deepEqual(log.sent, []);

    config['register.name.min_length'] = 2;
    commands.checkPaidNameChangeName(send);
    assert.deepEqual(log.sent, [ 'CheckUserName:{"name":"Bo"}' ]);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'checking', name: 'Bo' });
    assert.equal(state.paidNameChangeMessage, CHECKING);

    // Nothing else is asked while it is out.
    commands.checkPaidNameChangeName(send);
    assert.equal(log.sent.length, 1);

    const own = world();

    own.commands.openPaidNameChange();
    own.commands.editPaidNameChangeName(' Alice ');
    own.commands.checkPaidNameChangeName(own.send);
    assert.deepEqual(own.log.sent, []);
    assert.deepEqual(plain(own.state.paidNameChangeState), { kind: 'idle' });
    assert.equal(own.state.paidNameChangeMessage, 'You are already called Alice.');

    // In other case it is a name like any other.
    own.commands.editPaidNameChangeName('alice');
    assert.equal(own.state.paidNameChangeMessage, '');
    own.commands.checkPaidNameChangeName(own.send);
    assert.deepEqual(own.log.sent, [ 'CheckUserName:{"name":"alice"}' ]);
});

await test('only the answer for the name being checked counts, case aside: a free name goes into the field in its spelling and is checked', () => {
    const { state, log, commands, send } = world();

    commands.openPaidNameChange();
    commands.editPaidNameChangeName('  Bobby ');
    commands.checkPaidNameChangeName(send);

    commands.onPaidNameChangeNameChecked(0, 'Carl');
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'checking', name: 'Bobby' });
    assert.equal(state.paidNameChangeMessage, CHECKING);

    commands.onPaidNameChangeNameChecked(0, 'BOBBY');
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'checked', name: 'BOBBY' });
    assert.equal(state.paidNameChangeInput, 'BOBBY');
    assert.equal(state.paidNameChangeMessage, AVAILABLE('BOBBY'));

    // A second answer finds nothing being checked.
    commands.onPaidNameChangeNameChecked(5, 'BOBBY');
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'checked', name: 'BOBBY' });

    // Typing drops the check and the message.
    commands.editPaidNameChangeName('BOBBYS');
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });
    assert.equal(state.paidNameChangeMessage, '');
    assert.equal(log.sent.length, 1);
});

await test('a name in use or not a name is the user\'s to take as one of their reserved names or their own in other case; a change not allowed never is', () => {
    const { state, commands, checked } = world({ reserved: [ BOB ] });

    checked('Bob', 5);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'checked', name: 'Bob' });
    assert.equal(state.paidNameChangeMessage, AVAILABLE('Bob'));

    checked('ALICE', 4);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'checked', name: 'ALICE' });

    for (const name of [ 'Bob', 'ALICE', 'Zed' ]) {
        checked(name, 6);
        assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' }, name);
        assert.equal(state.paidNameChangeInput, name, name);
        assert.equal(state.paidNameChangeMessage, NOT_ALLOWED, name);
    }

    // Refused, the name can be checked again.
    commands.checkPaidNameChangeName(() => {});
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'checking', name: 'Zed' });
});

await test('a refused name says why, the field kept: too short or a bad format, too long, not a name, in use, not allowed, anything else', () => {
    const { state, checked } = world();
    const texts = {
        1: 'Sorry, the name you picked is too short.',
        2: 'Sorry, the name you picked is too short.',
        3: 'Sorry, the name you picked is too long.',
        4: 'Sorry, the name you picked cannot be used.',
        5: IN_USE,
        6: NOT_ALLOWED,
        7: 'We\'re currently having technical problems verifying new Habbo names. Please try again in a few minutes!',
    };

    for (const [ resultCode, text ] of Object.entries(texts)) {
        checked('Zed', Number(resultCode));
        assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' }, resultCode);
        assert.equal(state.paidNameChangeInput, 'Zed', resultCode);
        assert.equal(state.paidNameChangeMessage, text, resultCode);
    }
});

await test('an answer after the window closed is not the window\'s: the check went with it', () => {
    const { state, commands, send } = world();

    commands.openPaidNameChange();
    commands.editPaidNameChangeName('Bobby');
    commands.checkPaidNameChangeName(send);
    commands.closePaidNameChange();
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });
    assert.equal(state.paidNameChangeMessage, '');

    commands.onPaidNameChangeNameChecked(0, 'bobby');
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });
    assert.equal(state.paidNameChangeInput, 'Bobby');
    assert.equal(state.paidNameChangeMessage, '');

    commands.openPaidNameChange();
    assert.equal(state.paidNameChangeInput, '');
    assert.equal(state.paidNameChangeMessage, '');
});

await test('the store changing under the open window: a change blocked drops a check under way or done with its message, and the confirmation of a checked name', () => {
    const { state, set, log, commands, send, confirmsUp, checked } = world();

    // The offer comes again with a cooldown while a check is out; its answer finds nothing being checked.
    commands.openPaidNameChange();
    commands.editPaidNameChangeName('Bobby');
    commands.checkPaidNameChangeName(send);
    state.setPaidNameChangeOffer({ ...OFFER, cooldownDays: 3 });
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });
    assert.equal(state.paidNameChangeMessage, '');

    commands.onPaidNameChangeNameChecked(0, 'Bobby');
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });

    // The club ends while a checked name's confirmation is up.
    state.setPaidNameChangeOffer(OFFER);
    checked('Bobby');
    commands.confirmPaidNameChange(send);
    set({ clubLevel: 0 });
    assert.deepEqual(log.closed, [ 1 ]);
    assert.deepEqual(confirmsUp(), []);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });
    assert.equal(state.paidNameChangeMessage, '');

    // What leaves a change unblocked leaves a check alone.
    set({ clubLevel: 1 });
    checked('Bobby');
    set({ credits: 60 });
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'checked', name: 'Bobby' });
    assert.equal(state.paidNameChangeMessage, AVAILABLE('Bobby'));
});

await test('with the reserved names showing, a change blocked keeps a release\'s confirmation up', () => {
    const { state, set, log, commands, send, answer, checked } = world({ reserved: [ BOB, CARL ] });

    checked('Bobby');
    commands.showPaidNameChangeReservations(true);
    commands.releaseReservedName(send, CARL.id);
    set({ credits: 0 });
    assert.deepEqual(log.closed, []);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });

    answer(true);
    assert.deepEqual(log.sent.slice(1), [ 'ReleaseReservedName:{"reservedNameId":12}' ]);
});

await test('a change: the checked name confirmed with its price, one confirmation at a time; cancelled nothing is sent, OK sends it', () => {
    const { state, log, commands, send, confirmsUp, answer, checked } = world({ reserved: [ BOB ], config: { 'activitypoint.name.5': 'tooltip.diamonds' } });

    checked('Bobby');
    commands.confirmPaidNameChange(send);
    commands.confirmPaidNameChange(send);
    assert.deepEqual(confirmsUp(), [ [ TITLE, 'Are you sure you want to change your name?\nYour new name will be: Bobby\nPrice: 50 Credits + 10 diamonds', true ] ]);

    answer(false);
    assert.deepEqual(log.sent, [ 'CheckUserName:{"name":"Bobby"}' ]);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'checked', name: 'Bobby' });

    commands.confirmPaidNameChange(send);
    answer(true);
    assert.deepEqual(log.sent.slice(1), [ 'PurchaseNameChange:{"name":"Bobby"}' ]);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'purchasing' });
    assert.equal(state.paidNameChangeMessage, PROCESSING);

    // Nothing is checked, confirmed or released while it is out.
    commands.checkPaidNameChangeName(send);
    commands.confirmPaidNameChange(send);
    commands.releaseReservedName(send, BOB.id);
    assert.equal(log.sent.length, 2);
    assert.equal(log.confirms.length, 2);
});

await test('the price confirmed: the credits and the activity points by the catalogue\'s name, else Diamonds for type 5 or points, joined, or free', () => {
    const priceOf = (offer, config = {}) => {
        const { log, commands, send, checked } = world({ offer, config });

        checked('Bobby');
        commands.confirmPaidNameChange(send);

        return log.confirms[0].message.split('\n')[2];
    };

    assert.equal(priceOf(OFFER, { 'activitypoint.name.5': 'tooltip.diamonds' }), 'Price: 50 Credits + 10 diamonds');
    assert.equal(priceOf(OFFER), 'Price: 50 Credits + 10 Diamonds');
    assert.equal(priceOf({ ...OFFER, credits: 0, activityPointType: 0 }), 'Price: 10 points');
    assert.equal(priceOf({ ...OFFER, activityPoints: 0 }), 'Price: 50 Credits');
    assert.equal(priceOf({ ...OFFER, credits: 0, activityPoints: 0 }), 'Price: Free!');
});

await test('the OK sends the change only for the same check of the same name, at the same price', () => {
    // The check dropped while the confirmation is up.
    const dropped = world();

    dropped.checked('Bobby');
    dropped.commands.confirmPaidNameChange(dropped.send);
    dropped.commands.editPaidNameChangeName('Bobb');
    dropped.answer(true);
    assert.deepEqual(dropped.log.sent, [ 'CheckUserName:{"name":"Bobby"}' ]);

    // Another name checked meanwhile: its confirmation waits for this one, whose OK sends nothing.
    const other = world();

    other.checked('Bobby');
    other.commands.confirmPaidNameChange(other.send);
    other.checked('Carl');
    other.commands.confirmPaidNameChange(other.send);
    assert.equal(other.log.confirms.length, 1);

    other.answer(true);
    assert.deepEqual(other.log.sent, [ 'CheckUserName:{"name":"Bobby"}', 'CheckUserName:{"name":"Carl"}' ]);
    assert.deepEqual(plain(other.state.paidNameChangeState), { kind: 'checked', name: 'Carl' });

    other.commands.confirmPaidNameChange(other.send);
    other.answer(true);
    assert.deepEqual(other.log.sent.slice(2), [ 'PurchaseNameChange:{"name":"Carl"}' ]);

    // The price changed meanwhile, still paid for.
    const repriced = world();

    repriced.checked('Bobby');
    repriced.commands.confirmPaidNameChange(repriced.send);
    repriced.state.setPaidNameChangeOffer({ ...OFFER, credits: 60 });
    repriced.answer(true);
    assert.deepEqual(repriced.log.sent, [ 'CheckUserName:{"name":"Bobby"}' ]);
    assert.deepEqual(plain(repriced.state.paidNameChangeState), { kind: 'checked', name: 'Bobby' });
});

await test('a success closes the window and asks for the user object and the own profile', () => {
    const { state, listeners, log, system, commands, send, answer, checked } = world();

    checked('Bobby');
    commands.confirmPaidNameChange(send);
    answer(true);
    log.sent.length = 0;

    commands.onPaidNameChangeResult(send, 1);
    assert.ok(!system.visibleWindows.paid_name_change);
    assert.equal(listeners.size, 0);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });
    assert.equal(state.paidNameChangeMessage, '');
    assert.deepEqual(log.sent, [ 'InfoRetrieve', 'GetExtendedProfile:{"userId":7,"openProfile":false}' ]);

    // A result for no change under way is not the window's.
    commands.onPaidNameChangeResult(send, 1);
    assert.equal(log.sent.length, 2);
});

await test('a failed change says why in the open window: a name in use or reserved is taken, anything else went wrong', () => {
    const { state, system, commands, send, answer, checked } = world();

    for (const [ result, message ] of [ [ 3, IN_USE ], [ 4, IN_USE ], [ 2, WENT_WRONG ], [ 5, WENT_WRONG ], [ 6, WENT_WRONG ], [ 9, WENT_WRONG ] ]) {
        checked('Bobby');
        commands.confirmPaidNameChange(send);
        answer(true);
        commands.onPaidNameChangeResult(send, result);
        assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' }, String(result));
        assert.equal(state.paidNameChangeMessage, message, String(result));
        assert.equal(state.paidNameChangeInput, 'Bobby', String(result));
        assert.ok(system.visibleWindows.paid_name_change, String(result));
    }
});

await test('closing takes the confirmation, the check and the message with it; a change under way is still answered, its message kept for the next opening', () => {
    const { state, log, system, commands, send, answer, checked } = world();

    checked('Bobby');
    commands.confirmPaidNameChange(send);
    commands.showPaidNameChangeReservations(true);
    commands.closePaidNameChange();
    assert.deepEqual(log.closed, [ 1 ]);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });
    assert.equal(state.paidNameChangeMessage, '');
    assert.equal(state.paidNameChangeReservations, false);

    checked('Bobby');
    commands.confirmPaidNameChange(send);
    answer(true);
    commands.closePaidNameChange();
    assert.deepEqual(log.closed, [ 1 ], 'no confirmation up to close');
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'purchasing' });
    assert.equal(state.paidNameChangeMessage, PROCESSING);

    commands.onPaidNameChangeResult(send, 3);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });
    assert.equal(state.paidNameChangeMessage, IN_USE);
    assert.ok(!system.visibleWindows.paid_name_change);

    commands.openPaidNameChange();
    assert.equal(state.paidNameChangeInput, '');
    assert.equal(state.paidNameChangeMessage, IN_USE);

    // Closed during a change that succeeds, the window is asked to close again and the user object and profile are asked for.
    checked('Bobby');
    commands.confirmPaidNameChange(send);
    answer(true);
    commands.closePaidNameChange();
    commands.onPaidNameChangeResult(send, 1);
    assert.equal(state.paidNameChangeMessage, '');
    assert.deepEqual(log.sent.slice(-2), [ 'InfoRetrieve', 'GetExtendedProfile:{"userId":7,"openProfile":false}' ]);
});

await test('a release: the reserved name by its id confirmed, sent on OK and over with the next list; nothing else while it is out', () => {
    const { state, log, commands, send, confirmsUp, answer } = world({ reserved: [ BOB, CARL ] });

    commands.openPaidNameChange();
    commands.showPaidNameChangeReservations(true);
    commands.releaseReservedName(send, 99);
    assert.deepEqual(log.confirms, []);

    commands.releaseReservedName(send, CARL.id);
    commands.releaseReservedName(send, BOB.id);
    assert.deepEqual(confirmsUp(), [ [ TITLE, 'Are you sure you want to free up this name for other Habbos to use?\nCarl', true ] ]);

    answer(false);
    assert.deepEqual(log.sent, []);

    commands.releaseReservedName(send, CARL.id);
    answer(true);
    assert.deepEqual(log.sent, [ 'ReleaseReservedName:{"reservedNameId":12}' ]);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'releasing' });
    assert.equal(state.paidNameChangeMessage, '');

    commands.editPaidNameChangeName('Bobby');
    commands.checkPaidNameChangeName(send);
    commands.releaseReservedName(send, BOB.id);
    assert.equal(log.sent.length, 1);
    assert.equal(log.confirms.length, 2);

    commands.onReservedNames([ BOB ]);
    assert.deepEqual(plain(state.reservedNames), [ BOB ]);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'idle' });
    assert.equal(state.paidNameChangeReservations, true);
});

await test('a release confirmed after a new list sends nothing; one that frees a slot lets a change be checked, and a list leaves a check alone', () => {
    const { state, log, commands, send, answer } = world({ reserved: [ BOB, CARL, DAVE ] });

    // The slots are full: nothing is checked.
    commands.openPaidNameChange();
    commands.editPaidNameChangeName('Bobby');
    commands.checkPaidNameChangeName(send);
    assert.deepEqual(log.sent, []);

    // The list came again while the confirmation was up: the name it asked about is not in it.
    commands.releaseReservedName(send, BOB.id);
    commands.onReservedNames([ { ...BOB }, { ...CARL }, { ...DAVE } ]);
    answer(true);
    assert.deepEqual(log.sent, []);

    commands.releaseReservedName(send, BOB.id);
    answer(true);
    commands.onReservedNames([ CARL, DAVE ]);
    commands.checkPaidNameChangeName(send);
    assert.deepEqual(log.sent, [ 'ReleaseReservedName:{"reservedNameId":11}', 'CheckUserName:{"name":"Bobby"}' ]);

    commands.onPaidNameChangeNameChecked(0, 'Bobby');
    commands.onReservedNames([ CARL ]);
    assert.deepEqual(plain(state.paidNameChangeState), { kind: 'checked', name: 'Bobby' });
});
