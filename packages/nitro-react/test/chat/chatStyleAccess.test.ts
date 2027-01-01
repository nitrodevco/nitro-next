import assert from 'node:assert/strict';
import { test } from 'node:test';

import { canUseChatStyle, ChatStyleAccess, ChatStyleUser } from '../../src/chat/chatStyleAccess';

// The same cases as Turbo's ChatStyleAccessTests: the picker offers what the server lets its user say.
const may = (style: Partial<ChatStyleAccess>, user: Partial<ChatStyleUser> = {}): boolean => canUseChatStyle(
    { isSystemStyle: false, isPurchasable: false, isStaffOverrideable: false, isStaffOnly: false, isAmbassadorOnly: false, isHcOnly: false, ...style },
    { hasClub: false, isAmbassador: false, isStaff: false, ownsStyle: false, ...user },
);

void test('a style without a flag is everyone\'s', () => {
    assert.equal(may({}), true);
});

void test('each flag asks for its own', () => {
    assert.equal(may({ isHcOnly: true }), false);
    assert.equal(may({ isHcOnly: true }, { hasClub: true }), true);
    assert.equal(may({ isHcOnly: true }, { isStaff: true }), false);

    assert.equal(may({ isAmbassadorOnly: true }), false);
    assert.equal(may({ isAmbassadorOnly: true }, { isAmbassador: true }), true);
    assert.equal(may({ isAmbassadorOnly: true }, { isStaff: true }), true);

    assert.equal(may({ isStaffOnly: true }, { hasClub: true, isAmbassador: true }), false);
    assert.equal(may({ isStaffOnly: true }, { isStaff: true }), true);

    assert.equal(may({ isPurchasable: true }, { hasClub: true, isAmbassador: true, isStaff: true }), false);
    assert.equal(may({ isPurchasable: true }, { ownsStyle: true }), true);
});

void test('flags together all have to be met', () => {
    assert.equal(may({ isHcOnly: true, isPurchasable: true }, { hasClub: true }), false);
    assert.equal(may({ isHcOnly: true, isPurchasable: true }, { ownsStyle: true }), false);
    assert.equal(may({ isHcOnly: true, isPurchasable: true }, { hasClub: true, ownsStyle: true }), true);
});

void test('staff may pick it anyway passes club, not ownership', () => {
    assert.equal(may({ isHcOnly: true, isStaffOverrideable: true }, { isStaff: true }), true);
    assert.equal(may({ isHcOnly: true, isStaffOverrideable: true }), false);
    assert.equal(may({ isPurchasable: true, isStaffOverrideable: true }, { isStaff: true }), false);
    assert.equal(may({ isPurchasable: true, isHcOnly: true, isStaffOverrideable: true }, { isStaff: true, ownsStyle: true }), true);
});

void test('a system style is nobody\'s', () => {
    assert.equal(may({ isSystemStyle: true, isStaffOverrideable: true }, { hasClub: true, isAmbassador: true, isStaff: true, ownsStyle: true }), false);
});
