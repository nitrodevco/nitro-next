/**
 * The avatar switcher's packets, the avatar id at the end of the user object, and the paid name
 * change's flag on the name check.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { AvatarListMessage, AvatarManagementStateMessage, CheckUserNameComposer, CheckUserNameResultMessage, CreateAvatarComposer, CreateAvatarFailure, CreateAvatarResultMessage, GetAvatarListComposer, SwitchAvatarComposer, SwitchAvatarResultMessage, UserObjectMessage } from '../src';

/** A wrapper over typed values, failing on a read past them or of another type. */
const wrapperOf = (values: unknown[]) => {
    const queue = [ ...values ];
    const take = (type: string) => {
        assert.ok(queue.length, `read past the packet (${type})`);

        const value = queue.shift();

        assert.equal(typeof value, type);

        return value;
    };

    const wrapper = {
        readInt: () => take('number'),
        readString: () => take('string'),
        readBoolean: () => take('boolean'),
        get bytesAvailable() { return queue.length > 0; },
    } as unknown as IMessageDataWrapper;

    return { wrapper, left: () => queue.length };
};

void test('the avatar list reads the creatable slots, skips one value and ends on the empty slots when they are sent', () => {
    const avatars = [ { id: '12', name: 'Claudia', figure: 'hd-180-1' }, { id: '40', name: 'Other', figure: 'hd-600-1' } ];
    const values = [ 2, '12', 'Claudia', 'hd-180-1', '40', 'Other', 'hd-600-1', 3, 9 ];

    for (const [ trailing, emptySlots ] of [ [ [], 0 ], [ [ 5 ], 5 ] ] as [ number[], number ][]) {
        const { wrapper, left } = wrapperOf([ ...values, ...trailing ]);

        assert.deepEqual(new AvatarListMessage().parse(wrapper), { avatars, creatableSlots: 3, emptySlots });
        assert.equal(left(), 0);
    }
});

void test('a create is answered with the avatar, or a failure as its id, and the request', () => {
    assert.deepEqual(new CreateAvatarResultMessage().parse(wrapperOf([ '41', 'New', 'hd-180-1', 7 ]).wrapper), { avatar: { id: '41', name: 'New', figure: 'hd-180-1' }, requestId: 7 });
    assert.deepEqual(new CreateAvatarResultMessage().parse(wrapperOf([ CreateAvatarFailure.InvalidName, '', '' ]).wrapper), { avatar: { id: '-3', name: '', figure: '' }, requestId: null });
});

void test('a switch is answered with the ticket, and the state with the avatar it is for', () => {
    assert.deepEqual(new SwitchAvatarResultMessage().parse(wrapperOf([ 8, 'OK', 'ticket' ]).wrapper), { requestId: 8, status: 'OK', value: 'ticket' });
    assert.deepEqual(new AvatarManagementStateMessage().parse(wrapperOf([ '12', false ]).wrapper), { avatarId: '12', available: false });
});

void test('the switcher\'s requests', () => {
    assert.deepEqual(new GetAvatarListComposer({}).compose(), []);
    assert.deepEqual(new SwitchAvatarComposer({ requestId: 8, avatarId: '40' }).compose(), [ 8, '40' ]);
    assert.deepEqual(new CreateAvatarComposer({ name: 'New', gender: 'F', figure: 'hd-600-1', publicProfile: true, requestId: 7 }).compose(), [ 'New', 'F', 'hd-600-1', '', true, 7 ]);
});

void test('the user object ends on the avatar id only when the server sends one', () => {
    const user = [ 12, 'Claudia', 'hd-180-1', 'M', '', '', false, 1, 2, 3, false, '', false, false, false, '', 4, 5 ];

    assert.equal(new UserObjectMessage().parse(wrapperOf(user).wrapper).userInfo.avatarId, undefined);

    const { wrapper, left } = wrapperOf([ ...user, '12' ]);

    assert.equal(new UserObjectMessage().parse(wrapper).userInfo.avatarId, '12');
    assert.equal(left(), 0);
});

void test('only the paid name change flags its name check, and its answer', () => {
    assert.deepEqual(new CheckUserNameComposer({ name: 'New' }).compose(), [ 'New' ]);
    assert.deepEqual(new CheckUserNameComposer({ name: 'New', paidNameChange: true }).compose(), [ 'New', true ]);

    assert.equal(new CheckUserNameResultMessage().parse(wrapperOf([ 0, 'New', 0 ]).wrapper).paidNameChange, false);
    assert.equal(new CheckUserNameResultMessage().parse(wrapperOf([ 5, 'New', 1, 'New1', true ]).wrapper).paidNameChange, true);
});
