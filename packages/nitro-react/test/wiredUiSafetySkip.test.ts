/**
 * Build 147's warning before a room's own windows: the account's UI flag 4 that skips it
 * (`SessionDataManager.setWiredUIWarningIgnored`), and the minute it stays away after a room took it
 * away unread (`UnknownClass_875458.clear`).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { IOutgoingPacket } from '@nitrodevco/nitro-api';

import { setWiredUiWarningIgnored } from '../src/commands/user/userSettingsCommands';
import type { Send } from '../src/context/communication';
import { UiFlagEnum, userStore } from '../src/context/user';
import { wiredUiSafetySnooze } from '../src/context/wired/store/WiredUiSlice';
import { getTimer } from '../src/utils/getTimer';

void test('a room left with the warning up holds it back for 60 seconds, one left without it changes nothing', () => {
    const before = getTimer();
    const { wiredUiSafetySnoozedUntil } = wiredUiSafetySnooze({ wiredUiSafetyWarningVisible: true });

    assert.ok(wiredUiSafetySnoozedUntil !== undefined);
    assert.ok((wiredUiSafetySnoozedUntil >= (before + 60000)) && (wiredUiSafetySnoozedUntil <= (getTimer() + 60000)));
    assert.deepEqual(wiredUiSafetySnooze({ wiredUiSafetyWarningVisible: false }), {});
});

void test('the setting sends the whole flag word with bit 4 changed, and nothing when it is already so', () => {
    const sent: unknown[][] = [];
    const send = ((composer: IOutgoingPacket<object>) => sent.push(composer.compose())) as Send;

    userStore.setState({ uiFlags: UiFlagEnum.FriendBarExpanded | UiFlagEnum.RoomToolsExpanded });

    setWiredUiWarningIgnored(send, true);
    setWiredUiWarningIgnored(send, true);
    assert.deepEqual(sent, [ [ 7 ] ]);
    assert.equal(userStore.getState().uiFlags, 7);

    setWiredUiWarningIgnored(send, false);
    setWiredUiWarningIgnored(send, false);
    assert.deepEqual(sent, [ [ 7 ], [ 3 ] ]);
    assert.equal(userStore.getState().uiFlags, 3);
});
