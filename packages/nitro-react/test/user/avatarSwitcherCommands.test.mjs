/**
 * The avatar switcher over the real slice and commands (`avatarSwitcherCommands`): what each request
 * sends, what its answers lead to, and what neither a timeout, a cancel nor a stale answer may do.
 * The stores round it, the packets and the clock are stubbed.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loadSource } from '../../../../tools/load-source.mjs';

const plain = value => JSON.parse(JSON.stringify(value));

const ANN = { id: '7', name: 'Ann', figure: 'hd-180-1' };
const BOB = { id: '9', name: 'Bob', figure: 'hd-190-2' };
const LOOKS = [ { gender: 'f', figureString: 'hd-600-1' }, { gender: 'M', figureString: 'hd-180-3' }, { gender: 'U', figureString: 'hd-1-1' }, { gender: 'M', figureString: '' } ];
const LOADING = 'Loading…';
const WENT_WRONG = 'Something went wrong.';

/** Logged in as Ann, with the switcher closed; `storage` outlives the page. */
const world = ({ fullScreen = false, storage = new Map() } = {}) => {
    const state = { name: 'Ann' };
    const set = update => Object.assign(state, (typeof update === 'function') ? update(state) : update);
    const slice = loadSource('nitro-react/src/context/user/store/UserAvatarSwitcherSlice');

    Object.assign(state, slice.createUserAvatarSwitcherSlice(set));

    const log = { sent: [], tickets: [], front: [] };
    const system = { localizations: {}, visibleWindows: {} };
    const timers = new Map();
    let lastTimer = 0;
    const composer = name => class {
        constructor(params) {
            this.name = name;
            this.params = params;
        }
    };

    Object.assign(system, {
        showWindow: (name) => {
            system.visibleWindows = { [name]: {} };
        },
        hideWindow: () => {
            system.visibleWindows = {};
        },
        bringWindowToFront: id => log.front.push(id),
    });

    const commands = loadSource('nitro-react/src/commands/user/avatarSwitcherCommands', {
        '@nitrodevco/nitro-api': { AvatarGenderType: { Male: 'M', Female: 'F' } },
        '@nitrodevco/nitro-packets': {
            CheckUserNameComposer: composer('CheckUserName'),
            CreateAvatarComposer: composer('CreateAvatar'),
            CreateAvatarFailure: { TooManyAvatars: '-1', OutOfSlots: '-2', InvalidName: '-3', InvalidFigure: '-4', IdentityNotVerified: '-5' },
            GetAvatarListComposer: composer('GetAvatarList'),
            GetHotLooksComposer: composer('GetHotLooks'),
            SwitchAvatarComposer: composer('SwitchAvatar'),
            UpdateFigureDataComposer: composer('UpdateFigureData'),
        },
        '#base/context/communication': {},
        '#base/context/system': {
            configBoolean: (key, fallback = false) => ((key === 'classic.avatar.creation.fullscreen.enabled') ? fullScreen : fallback),
            configInteger: (_key, fallback) => fallback,
            configString: () => '',
            systemStore: { getState: () => system },
            translate: (_key, fallback) => fallback,
        },
        '#base/context/user': {
            AVATAR_SWITCHER_FRAME_ID: slice.AVATAR_SWITCHER_FRAME_ID,
            PAID_NAME_CHANGE_CHECK_RESULT: { Available: 0, TooShort: 1, InvalidFormat: 2, TooLong: 3 },
            userStore: { getState: () => state },
        },
        '#base/utils': loadSource('nitro-react/src/utils/avatarNameRules'),
        '../system/connectionCommands': { rebootClientWithTicket: ticket => log.tickets.push(ticket) },
    }, {
        setTimeout: (run, delay) => {
            timers.set(++lastTimer, { run, delay });

            return lastTimer;
        },
        clearTimeout: id => timers.delete(id),
        window: { sessionStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) } },
    });

    const send = packet => log.sent.push([ packet.name, plain(packet.params) ]);

    /** What was sent since the last look. */
    const sent = () => log.sent.splice(0);

    /** The one request out runs out of time. */
    const timeOut = () => {
        assert.equal(timers.size, 1);

        const [ [ id, { run, delay } ] ] = timers;

        assert.equal(delay, 15000);
        timers.delete(id);
        run();
    };

    const switcher = () => plain(state.avatarSwitcher);

    /** Open, its list answered. */
    const open = (creatableSlots = 1) => {
        commands.openAvatarSwitcher(send);
        commands.onAvatarList({ avatars: [ ANN, BOB ], creatableSlots, emptySlots: 0 });
        sent();
    };

    /** Creating, the looks answered, a name typed. */
    const creating = (name = 'Cat') => {
        open();
        commands.startAvatarCreation(send);
        commands.onAvatarSwitcherHotLooks(LOOKS);
        commands.editAvatarName(name);
        sent();
    };

    return { state, system, log, timers, storage, commands, send, sent, timeOut, switcher, open, creating };
};

await test('the window opens on a list it asks for, and comes to the front when it is up', () => {
    const { commands, send, sent, log, system, switcher } = world();

    commands.openAvatarSwitcher(send);
    assert.ok(system.visibleWindows.avatar_switcher);
    assert.deepEqual(sent(), [ [ 'GetAvatarList', {} ] ]);
    assert.equal(switcher().status, LOADING);

    commands.onAvatarList({ avatars: [ ANN, BOB ], creatableSlots: 2, emptySlots: 1 });
    assert.deepEqual([ switcher().status, switcher().operation, switcher().avatars.length, switcher().creatableSlots, switcher().emptySlots ], [ '', null, 2, 2, 1 ]);

    commands.openAvatarSwitcher(send);
    assert.deepEqual([ log.front, sent() ], [ [ 'avatar_switcher' ], [] ]);
});

await test('an empty list, or none in time, went wrong', () => {
    const empty = world();

    empty.commands.openAvatarSwitcher(empty.send);
    empty.commands.onAvatarList({ avatars: [], creatableSlots: 0, emptySlots: 0 });
    assert.equal(empty.switcher().status, WENT_WRONG);

    const late = world();

    late.commands.openAvatarSwitcher(late.send);
    late.timeOut();
    assert.equal(late.switcher().status, WENT_WRONG);
    // Its answer no longer counts.
    late.commands.onAvatarList({ avatars: [ ANN ], creatableSlots: 0, emptySlots: 0 });
    assert.deepEqual(late.switcher().avatars, []);
});

await test('another avatar is switched to with the ticket the server answers; the own one closes the window', () => {
    const { commands, send, sent, log, system, open, switcher } = world();

    open();
    commands.pickSwitcherAvatar(send, BOB);

    const [ [ name, { requestId, avatarId } ] ] = sent();

    assert.deepEqual([ name, avatarId ], [ 'SwitchAvatar', '9' ]);
    // Nothing else is taken meanwhile, closing included.
    commands.pickSwitcherAvatar(send, ANN);
    commands.startAvatarCreation(send);
    commands.closeAvatarSwitcher();
    assert.deepEqual([ sent(), switcher().operation, !!system.visibleWindows.avatar_switcher ], [ [], 'switch', true ]);

    commands.onAvatarSwitched(send, { requestId: requestId + 1, status: 'OK', value: 'other' });
    assert.deepEqual(log.tickets, []);
    commands.onAvatarSwitched(send, { requestId, status: 'OK', value: 'ticket' });
    assert.deepEqual([ log.tickets, system.visibleWindows ], [ [ 'ticket' ], {} ]);

    open();
    commands.pickSwitcherAvatar(send, ANN);
    assert.deepEqual([ sent(), system.visibleWindows ], [ [], {} ]);
});

await test('a refused switch says so and stays on the list', () => {
    const { commands, send, sent, log, open, switcher } = world();

    open();
    commands.pickSwitcherAvatar(send, BOB);

    const [ [ , { requestId } ] ] = sent();

    commands.onAvatarSwitched(send, { requestId, status: 'BANNED', value: '' });
    assert.deepEqual([ switcher().status, switcher().operation, log.tickets, sent() ], [ WENT_WRONG, null, [], [] ]);
});

await test('the window\'s form wants a look, checks the name and makes the avatar with both, then goes on as it', () => {
    const { commands, send, sent, log, creating, switcher, storage } = world();

    creating();
    assert.deepEqual(switcher().looks, [ { figure: 'hd-600-1', gender: 'F' }, { figure: 'hd-180-3', gender: 'M' } ]);

    commands.submitAvatarCreation(send);
    assert.deepEqual([ switcher().status, sent() ], [ 'Choose a starter look.', [] ]);

    commands.pickAvatarLook(switcher().looks[0]);
    commands.setAvatarPublicProfile(true);
    commands.submitAvatarCreation(send);
    assert.deepEqual(sent(), [ [ 'CheckUserName', { name: 'Cat' } ] ]);

    // An answer for another name, as a name change elsewhere asks for, is not this one's.
    commands.onAvatarNameChecked(send, 0, 'Dog');
    assert.deepEqual(sent(), []);
    commands.onAvatarNameChecked(send, 0, 'Cat');

    const [ [ name, { requestId, ...made } ] ] = sent();

    assert.deepEqual([ name, made ], [ 'CreateAvatar', { name: 'Cat', gender: 'F', figure: 'hd-600-1', publicProfile: true } ]);
    assert.equal(switcher().nameEditable, false);
    commands.cancelAvatarCreation();
    assert.equal(switcher().creation, 'window');

    commands.onAvatarCreated(send, { avatar: { id: '12', name: 'Cat', figure: '' }, requestId });

    const [ [ next, { requestId: switchId, avatarId } ] ] = sent();

    assert.deepEqual([ next, avatarId ], [ 'SwitchAvatar', '12' ]);
    commands.onAvatarSwitched(send, { requestId: switchId, status: 'OK', value: 'new' });
    assert.deepEqual([ log.tickets, storage.size ], [ [ 'new' ], 0 ]);
});

await test('typing ends a name\'s check, and a bad name is not asked about', () => {
    const { commands, send, sent, creating, switcher } = world();

    creating();
    commands.pickAvatarLook(switcher().looks[0]);
    commands.submitAvatarCreation(send);
    commands.editAvatarName('Cats');
    assert.deepEqual([ switcher().operation, switcher().status ], [ null, '' ]);

    sent();
    commands.onAvatarNameChecked(send, 0, 'Cats');
    commands.editAvatarName('C');
    assert.equal(switcher().nameError, 'That name is too short. 3–15 characters.');
    commands.submitAvatarCreation(send);
    assert.deepEqual(sent(), []);
});

await test('a taken name says so at the field', () => {
    const { commands, send, creating, switcher } = world();

    creating();
    commands.pickAvatarLook(switcher().looks[0]);

    for (const [ code, text ] of [ [ 5, 'That name cannot be used.' ], [ 3, 'That name is too long.' ], [ 2, 'That name is too short.' ] ]) {
        commands.submitAvatarCreation(send);
        commands.onAvatarNameChecked(send, code, 'Cat');
        assert.deepEqual([ switcher().nameError, switcher().status ], [ text, '' ]);
    }
});

/** The form sent, up to the answer to `CreateAvatar`, whose request id is returned. */
const submitted = ({ commands, send, sent, creating, switcher }) => {
    creating();
    commands.pickAvatarLook(switcher().looks[0]);
    commands.submitAvatarCreation(send);
    commands.onAvatarNameChecked(send, 0, 'Cat');

    return sent().at(-1)[1].requestId;
};

await test('each refusal leads back to what can be done about it', () => {
    const refused = (id) => {
        const made = world();
        const requestId = submitted(made);

        made.commands.onAvatarCreated(made.send, { avatar: { id, name: '', figure: '' }, requestId });

        const { creation, status, statusIsError, nameError, look } = made.switcher();

        return { creation, status, statusIsError, nameError, look: !!look, sent: made.sent().map(([ name ]) => name), made };
    };
    const unverified = refused('-5');
    const badName = refused('-3');
    const full = refused('-2');
    const badFigure = refused('-4');
    const other = refused('0');

    assert.deepEqual([ unverified.creation, unverified.statusIsError, unverified.status ], [ 'window', true, 'Verify your email address before creating another avatar.' ]);
    assert.deepEqual([ badName.nameError, badName.status, badName.made.switcher().nameEditable ], [ 'That name cannot be used.', '', true ]);
    assert.deepEqual([ full.creation, full.sent ], [ null, [ 'GetAvatarList' ] ]);
    full.made.commands.onAvatarList({ avatars: [ ANN ], creatableSlots: 0, emptySlots: 0 });
    assert.equal(full.made.switcher().status, 'You have no free avatar slots.');
    assert.deepEqual([ badFigure.look, badFigure.sent ], [ false, [ 'GetHotLooks' ] ]);
    assert.deepEqual([ other.creation, other.status ], [ 'window', WENT_WRONG ]);
});

await test('an avatar that was not answered for may have been made, so the list is asked for again', () => {
    const made = world();
    const requestId = submitted(made);

    made.timeOut();
    assert.deepEqual([ made.switcher().creation, made.sent() ], [ null, [ [ 'GetAvatarList', {} ] ] ]);
    made.commands.onAvatarList({ avatars: [ ANN, BOB ], creatableSlots: 0, emptySlots: 0 });
    assert.equal(made.switcher().status, WENT_WRONG);

    // A late answer does not switch.
    made.commands.onAvatarCreated(made.send, { avatar: { id: '12', name: 'Cat', figure: '' }, requestId });
    assert.deepEqual(made.sent(), []);
});

await test('the full screen makes it with the hotel\'s look of the gender chosen, and puts on its own once logged in', () => {
    const storage = new Map();
    const made = world({ fullScreen: true, storage });
    const { commands, send, sent, switcher } = made;

    made.creating();
    assert.deepEqual([ switcher().creation, switcher().look, switcher().looks ], [ 'fullScreen', { figure: 'hd-600-1', gender: 'F' }, [] ]);

    commands.submitAvatarCreation(send, { figure: 'hd-205-4', gender: 'M' });
    commands.onAvatarNameChecked(send, 0, 'Cat');

    const [ , { requestId, figure, gender } ] = sent().at(-1);

    assert.deepEqual([ figure, gender ], [ 'hd-180-3', 'M' ]);
    commands.onAvatarCreated(send, { avatar: { id: '12', name: 'Cat', figure: '' }, requestId });

    // The page loads again, as Ann first (a switch that failed), then as Cat.
    const again = world({ storage });

    again.commands.onAvatarSwitcherState(again.send, '7', true);
    assert.deepEqual([ again.state.avatarSwitcherAvailable, again.sent() ], [ true, [] ]);
    again.commands.onAvatarSwitcherState(again.send, '12', true);
    again.commands.onAvatarSwitcherState(again.send, '12', true);
    assert.deepEqual(again.sent(), [ [ 'UpdateFigureData', { figure: 'hd-205-4', gender: 'M' } ] ]);
});

await test('cancelling drops what was under way; the looks are asked for once', () => {
    const { commands, send, sent, creating, switcher } = world();

    creating();
    commands.pickAvatarLook(switcher().looks[0]);
    commands.submitAvatarCreation(send);
    commands.cancelAvatarCreation();
    assert.deepEqual([ switcher().creation, switcher().operation, switcher().status ], [ null, null, '' ]);

    sent();
    commands.startAvatarCreation(send);
    assert.deepEqual([ sent(), switcher().looks.length, switcher().look, switcher().name ], [ [], 2, null, '' ]);
});

await test('a server that takes the switcher away closes it, whatever is under way', () => {
    const { commands, send, open, system, state, timers } = world();

    open();
    commands.pickSwitcherAvatar(send, BOB);
    commands.onAvatarSwitcherState(send, '7', false);
    assert.deepEqual([ system.visibleWindows, state.avatarSwitcherAvailable, timers.size ], [ {}, false, 0 ]);
});
