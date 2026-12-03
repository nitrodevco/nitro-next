/**
 * Build 128's paid name change: what a change needs and what blocks it (`UnknownClass_d4f944`), and
 * when the answer to a check makes a name one the user may take (`UnknownClass_b2d590.unk_835799`).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { IPaidNameChangeOffer, IReservedName } from '@nitrodevco/nitro-packets';

import { getPaidNameChangeRequirements, isPaidNameChangeNameAvailable, PAID_NAME_CHANGE_CHECK_RESULT, PaidNameChangePurse } from '../src/context/user/store/UserPaidNameChangeSlice';

const DIAMONDS = 5;

const offer = (extra: Partial<IPaidNameChangeOffer> = {}): IPaidNameChangeOffer => ({
    credits: 50,
    activityPoints: 0,
    activityPointType: DIAMONDS,
    cooldownDays: 0,
    reservedNamesLimit: 3,
    banned: false,
    ...extra,
});

const purse = (credits: number, diamonds = 0): PaidNameChangePurse => ({ credits, activityPoints: { [DIAMONDS]: diamonds } });
const rich = purse(1000, 1000);

const reserved = (id: number, name: string): IReservedName => ({ id, name });

void test('everything met: nothing blocks the change', () => {
    const { met, blocker } = getPaidNameChangeRequirements(offer(), 0, true, rich);

    assert.deepEqual(met, { cooldown: true, club: true, funds: true, slots: true });
    assert.equal(blocker, undefined);
});

void test('no offer: unavailable, and nothing that needs the offer is met', () => {
    const { met, blocker } = getPaidNameChangeRequirements(null, 0, true, rich);

    assert.equal(blocker, 'unavailable');
    assert.deepEqual(met, { cooldown: false, club: true, funds: false, slots: false });
});

void test('a banned account is blocked as banned before anything else', () => {
    assert.equal(getPaidNameChangeRequirements(offer({ banned: true, cooldownDays: 4 }), null, false, purse(0)).blocker, 'banned');
});

void test('a limit on reserved names with no list yet is still loading; with no limit the list is not waited for', () => {
    assert.equal(getPaidNameChangeRequirements(offer({ cooldownDays: 4 }), null, true, rich).blocker, 'loading');
    assert.equal(getPaidNameChangeRequirements(offer({ reservedNamesLimit: 0 }), null, true, rich).blocker, undefined);
    assert.equal(getPaidNameChangeRequirements(offer({ reservedNamesLimit: 0 }), null, true, rich).met.slots, true);
});

void test('the first requirement unmet blocks, in the order cooldown, club, funds, slots', () => {
    const everythingWrong = getPaidNameChangeRequirements(offer({ cooldownDays: 2 }), 3, false, purse(0));

    assert.equal(everythingWrong.blocker, 'cooldown');
    assert.deepEqual(everythingWrong.met, { cooldown: false, club: false, funds: false, slots: false });
    assert.equal(getPaidNameChangeRequirements(offer(), 3, false, purse(0)).blocker, 'club');
    assert.equal(getPaidNameChangeRequirements(offer(), 3, true, purse(0)).blocker, 'funds');
    assert.equal(getPaidNameChangeRequirements(offer(), 3, true, rich).blocker, 'slots');
});

void test('the funds: credits and the offer\'s activity points each free or in the purse', () => {
    const both = offer({ credits: 50, activityPoints: 20 });

    assert.equal(getPaidNameChangeRequirements(both, 0, true, purse(50, 20)).met.funds, true);
    assert.equal(getPaidNameChangeRequirements(both, 0, true, purse(49, 20)).met.funds, false);
    assert.equal(getPaidNameChangeRequirements(both, 0, true, purse(50, 19)).met.funds, false);
    assert.equal(getPaidNameChangeRequirements(offer({ credits: 0, activityPoints: 0 }), 0, true, purse(0)).met.funds, true);
    // Points of another type do not pay for the offer's.
    assert.equal(getPaidNameChangeRequirements(offer({ credits: 0, activityPoints: 5, activityPointType: 0 }), 0, true, purse(0, 100)).met.funds, false);
});

void test('the slots: fewer reserved names than the limit, or no limit', () => {
    assert.equal(getPaidNameChangeRequirements(offer({ reservedNamesLimit: 3 }), 2, true, rich).met.slots, true);
    assert.equal(getPaidNameChangeRequirements(offer({ reservedNamesLimit: 3 }), 3, true, rich).met.slots, false);
    assert.equal(getPaidNameChangeRequirements(offer({ reservedNamesLimit: 0 }), 9, true, rich).met.slots, true);
});

void test('a free name is available', () => {
    assert.equal(isPaidNameChangeNameAvailable(PAID_NAME_CHANGE_CHECK_RESULT.Available, 'Newbie', [], 'Frank'), true);
});

void test('a name in use or not a name is available when it is one of the user\'s reserved names, as spelled', () => {
    const names = [ reserved(1, 'OldName'), reserved(2, 'Older') ];

    assert.equal(isPaidNameChangeNameAvailable(PAID_NAME_CHANGE_CHECK_RESULT.InUse, 'OldName', names, 'Frank'), true);
    assert.equal(isPaidNameChangeNameAvailable(PAID_NAME_CHANGE_CHECK_RESULT.Invalid, 'Older', names, 'Frank'), true);
    assert.equal(isPaidNameChangeNameAvailable(PAID_NAME_CHANGE_CHECK_RESULT.InUse, 'oldname', names, 'Frank'), false);
    assert.equal(isPaidNameChangeNameAvailable(PAID_NAME_CHANGE_CHECK_RESULT.InUse, 'Someone', names, 'Frank'), false);
    assert.equal(isPaidNameChangeNameAvailable(PAID_NAME_CHANGE_CHECK_RESULT.InUse, 'OldName', null, 'Frank'), false);
});

void test('the user\'s own name differing only in case is available; the same spelling is not', () => {
    assert.equal(isPaidNameChangeNameAvailable(PAID_NAME_CHANGE_CHECK_RESULT.InUse, 'FRANK', [], 'Frank'), true);
    assert.equal(isPaidNameChangeNameAvailable(PAID_NAME_CHANGE_CHECK_RESULT.InUse, 'Frank', [], 'Frank'), false);
});

void test('too short, too long, a bad format or a change not allowed stays refused, reserved or not', () => {
    const names = [ reserved(1, 'OldName') ];

    for (const code of [ PAID_NAME_CHANGE_CHECK_RESULT.TooShort, PAID_NAME_CHANGE_CHECK_RESULT.InvalidFormat, PAID_NAME_CHANGE_CHECK_RESULT.TooLong, PAID_NAME_CHANGE_CHECK_RESULT.ChangeNotAllowed ]) {
        assert.equal(isPaidNameChangeNameAvailable(code, 'OldName', names, 'Frank'), false);
        assert.equal(isPaidNameChangeNameAvailable(code, 'FRANK', names, 'Frank'), false);
    }
});
