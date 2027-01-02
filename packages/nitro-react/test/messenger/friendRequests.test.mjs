/**
 * Answering friend requests in the friend list (`friendListCommands`): an answered request's bubble
 * over its sender in the room goes with it.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loadSource } from '../../../../tools/load-source.mjs';

const OPEN = 0;
const ACCEPTED = 1;
const DECLINED = 2;
const FAILED = 3;

const friendList = ({ friendLimit = 10 } = {}) => {
    const hidden = [];
    const sent = [];
    const state = {
        friends: { 50: { playerId: 50 } },
        userFriendLimit: friendLimit,
        extendedFriendLimit: friendLimit,
        requests: {
            1: { playerId: 1, state: OPEN },
            2: { playerId: 2, state: FAILED },
            3: { playerId: 3, state: DECLINED },
        },
        setFriendRequestsState: (ids, requestState) => {
            for (const id of ids) state.requests[id] = { ...state.requests[id], state: requestState };
        },
    };
    class Composer {
        constructor(data) {
            this.data = data;
        }
    }
    const commands = loadSource('nitro-react/src/commands/user/friendListCommands', {
        '@nitrodevco/nitro-packets': {
            AcceptFriendComposer: Composer,
            DeclineFriendComposer: Composer,
            FriendRequestStateType: { Open: OPEN, Accepted: ACCEPTED, Declined: DECLINED, Failed: FAILED },
        },
        '#base/context/communication': {},
        '#base/context/notifications': {},
        '#base/context/room': { roomStore: { getState: () => ({ removeRoomFriendRequest: id => hidden.push(id) }) } },
        '#base/context/system': { systemStore: { getState: () => ({ getLocalizationValue: key => key, showSimpleAlert: () => undefined }) } },
        '#base/context/user': { userStore: { getState: () => state } },
        '#base/utils': {},
        '../room/roomUserCommands': {},
    });

    return { commands, hidden, sent, send: composer => sent.push(composer.data) };
};

await test('accepting or declining one request hides its bubble', () => {
    const { commands, hidden, sent, send } = friendList();

    commands.acceptFriendRequest(send, 1);
    commands.declineFriendRequest(send, 2);

    assert.deepEqual(hidden, [ 1, 2 ]);
    assert.equal(sent.length, 2);
});

await test('a request a full list refuses keeps its bubble', () => {
    const { commands, hidden, sent, send } = friendList({ friendLimit: 1 });

    commands.acceptFriendRequest(send, 1);

    assert.deepEqual(hidden, []);
    assert.equal(sent.length, 0);
});

await test('answering all hides the bubbles of those not answered yet', () => {
    for (const command of [ 'acceptAllFriendRequests', 'declineAllFriendRequests' ]) {
        const { commands, hidden, send } = friendList();

        commands[command](send);

        assert.deepEqual(hidden, [ 1, 2 ], command);
    }
});
