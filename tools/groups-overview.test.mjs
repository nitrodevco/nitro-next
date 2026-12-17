/**
 * The groups window and the invitations as build 140's `UnknownComponent_d092c5` runs them: what its
 * links do, what an invitation coming in, answered or gone changes, and what is asked again.
 *
 * Runs the real commands on the real store slices and packets; the notifications and the dialogs are stubbed.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createStore } from 'zustand/vanilla';

import { createLoader } from './load-source.mjs';

const source = path => new URL(`../packages/${path}`, import.meta.url);
const load = createLoader();

const packets = Object.assign({}, ...[
    'incoming/Data/GroupOverviewParser',
    'incoming/Data/MemberDataParser',
    'incoming/Users/GroupInvitationActionResultMessage',
    'incoming/Users/GroupInvitationUpdateMessage',
    'outgoing/Users/CancelGroupInvitationComposer',
    'outgoing/Users/GetGroupInvitationModeComposer',
    'outgoing/Users/GetGroupsOverviewComposer',
    'outgoing/Users/GetGuildMembersComposer',
    'outgoing/Users/GetHabboGroupDetailsComposer',
    'outgoing/Users/InviteFriendToGroupComposer',
    'outgoing/Users/InviteRoomUserToGroupComposer',
    'outgoing/Users/RejectAllGroupInvitationsComposer',
    'outgoing/Users/RespondGroupInvitationComposer',
    'outgoing/Users/SetGroupInvitationModeComposer',
].map(path => load(source(`nitro-packets/src/${path}.ts`))));

const loadSlice = name => load(source(`nitro-react/src/context/groups/store/${name}.ts`), { '@nitrodevco/nitro-packets': packets }, { performance });
const overviewSlice = loadSlice('GroupsOverviewSlice');
const membersSlice = loadSlice('GroupMembersSlice');
const store = createStore()((...args) => ({ ...overviewSlice.createGroupsOverviewSlice(...args), ...membersSlice.createGroupMembersSlice(...args) }));
const { GROUP_INVITE_SENDING, GROUP_INVITE_SENT } = overviewSlice;

const notices = [];

const external = {
    '@nitrodevco/nitro-packets': packets,
    '#base/context/groups': { ...overviewSlice, ...membersSlice, ...loadSlice('GroupsOverviewPages'), groupStore: store },
    '#base/context/notifications': { notificationStore: { getState: () => ({ addNotification: text => notices.push(text) }) } },
    '#base/context/system': { systemStore: { getState: () => ({ bringWindowToFront: () => undefined, closeDialog: () => undefined, showConfirm: () => 1 }) }, translate: key => key },
};
const loadCommands = name => load(source(`nitro-react/src/commands/groups/${name}.ts`), external, { setTimeout: (callback, delay) => setTimeout(() => callback(), delay), clearTimeout: timer => clearTimeout(timer) });
const { closeGroupsOverview, inviteFriendToGroup, onGroupInvitationActionResult, onGroupInvitationCount, onGroupInvitationUpdate, onGroupInviteFriendsDetails, onGroupInviteResult, onGroupsOverview, openGroupsLink, postponeGroupInvitation, refreshGroupsOverview, resetGroupsOverview, respondGroupInvitation, selectGroupsOverviewCategory, silenceGroupInvitations } = loadCommands('groupsOverviewCommands');
const { filterGroupMembers, onGroupMembers, reloadGroupMembers } = loadCommands('groupMembersSearchCommands');

/** The modules run in a context of their own, whose arrays are not this one's. */
const plain = value => JSON.parse(JSON.stringify(value));

const INVITATIONS = 3;

const group = groupId => ({ groupId, name: `Group ${groupId}`, description: '', badgeCode: '', memberCount: 1, role: 0, homeRoomId: 0 });
const invited = invitationId => ({ ...group(invitationId), invitationId, inviterId: 5, inviterName: 'Kim', score: 0, creationDate: '' });

const added = (invitationId, roomId, pendingCount) => ({ changeType: 0, invitationId, groupId: invitationId, pendingCount, invitation: { roomId, group: group(invitationId), inviterId: 5, inviterName: 'Kim' } });
const removed = (invitationId, pendingCount) => ({ changeType: 1, invitationId, groupId: invitationId, pendingCount, invitation: null });

const state = () => store.getState();
const popupId = () => state().groupInvitationPopup?.invitationId;

/** A fresh login, and everything sent since. */
const setUp = () => {
    const sent = [];
    const send = (packet) => {
        sent.push(packet);
    };
    const requests = () => sent.filter(packet => packet instanceof packets.GetGroupsOverviewComposer);
    const texts = () => [ ...notices ];

    notices.length = 0;
    store.getState().closeGroupMembers();
    resetGroupsOverview();

    /** Answers the last page asked for with these entries. */
    const answer = (entries, totalEntries = entries.length) => {
        const [ requestId, category, pageIndex, pageSize, normalizedQuery ] = requests().at(-1).compose();

        onGroupsOverview({ requestId, resultCode: 0, category, pageIndex, pageSize, normalizedQuery, totalEntries, entries });
    };

    return { sent, send, requests, texts, answer };
};

await test('the link opens the trending groups, or the invitations when any wait', () => {
    const { send, requests } = setUp();

    openGroupsLink(send, [ 'groups', 'open' ]);
    assert.equal(state().groupsOverview.visible, true);
    assert.equal(state().groupsOverview.category, 4);
    assert.equal(requests().length, 1);

    closeGroupsOverview();
    onGroupInvitationCount(2);
    openGroupsLink(send, [ 'groups', 'open' ]);
    assert.equal(state().groupsOverview.category, INVITATIONS);
});

await test('invitations pop up one after another, and one that is gone makes way', () => {
    const { send } = setUp();

    onGroupInvitationUpdate(send, added(1, 70, 1));
    onGroupInvitationUpdate(send, added(2, 70, 2));
    onGroupInvitationUpdate(send, added(3, 70, 3));
    assert.equal(popupId(), 1);
    assert.equal(state().groupInvitationCount, 3);

    onGroupInvitationUpdate(send, removed(2, 2));
    postponeGroupInvitation();
    assert.equal(popupId(), 3);
});

await test('an invitation without a room, or from a silenced one, is only notified', () => {
    const { send, texts } = setUp();

    onGroupInvitationUpdate(send, added(1, 0, 1));
    assert.equal(popupId(), undefined);
    assert.deepEqual(texts(), [ '${groups.invitation.notification}' ]);

    onGroupInvitationUpdate(send, added(2, 70, 2));
    silenceGroupInvitations(true, false);
    onGroupInvitationUpdate(send, added(3, 70, 3));
    onGroupInvitationUpdate(send, added(4, 71, 4));
    assert.equal(popupId(), 2);
    assert.equal(texts().length, 2);

    postponeGroupInvitation();
    assert.equal(popupId(), 4);
});

await test('an invitation is answered once, and an answer that failed says why in the popup', () => {
    const { send, sent } = setUp();

    onGroupInvitationUpdate(send, added(1, 70, 1));
    respondGroupInvitation(send, 1, true);
    respondGroupInvitation(send, 1, false);
    assert.deepEqual(plain(sent.filter(packet => packet instanceof packets.RespondGroupInvitationComposer).map(packet => packet.compose())), [ [ 1, 0 ] ]);

    onGroupInvitationActionResult(send, { invitationId: 1, groupId: 1, action: 0, resultCode: 4, stillPending: true, pendingCount: null, group: null });
    assert.equal(popupId(), 1);
    assert.equal(state().groupInvitationPopupError, 4);
    assert.deepEqual(plain(state().sentGroupInvitationIds), []);

    onGroupInvitationActionResult(send, { invitationId: 1, groupId: 1, action: 0, resultCode: 0, stillPending: false, pendingCount: 0, group: null });
    assert.equal(popupId(), undefined);
});

await test('an invitation joins the open list and leaves it without another request, once', () => {
    const { send, requests, answer } = setUp();

    openGroupsLink(send, [ 'groups', 'invites' ]);
    answer([ invited(1), invited(2) ]);

    onGroupInvitationUpdate(send, added(3, 0, 3));
    assert.deepEqual(plain(state().groupsOverview.entries.map(entry => entry.invitationId)), [ 3, 1, 2 ]);
    assert.equal(state().groupsOverview.totalEntries, 3);

    onGroupInvitationActionResult(send, { invitationId: 1, groupId: 1, action: 1, resultCode: 0, stillPending: false, pendingCount: 2, group: null });
    onGroupInvitationUpdate(send, removed(1, 2));
    assert.deepEqual(plain(state().groupsOverview.entries.map(entry => entry.invitationId)), [ 3, 2 ]);
    assert.equal(state().groupsOverview.totalEntries, 2);
    assert.equal(requests().length, 1);
});

await test('a list that changed while its page was coming is asked for again, and a closed one not at all', () => {
    const { send, requests, answer } = setUp();

    openGroupsLink(send, [ 'groups', 'open' ]);
    refreshGroupsOverview(send);
    assert.equal(requests().length, 1);

    answer([ invited(1) ]);
    assert.equal(requests().length, 2);
    assert.equal(state().groupsOverview.loading, true);

    answer([ invited(1) ]);
    assert.equal(state().groupsOverview.loading, false);

    selectGroupsOverviewCategory(send, 4);
    assert.equal(requests().length, 2, 'the category shown is not asked for again');

    closeGroupsOverview();
    refreshGroupsOverview(send);
    assert.equal(requests().length, 2);
});

await test('inviting friends is for the group\'s owner and admins, and says how far it is', () => {
    const { send, sent, texts } = setUp();
    const details = isAdmin => ({ groupId: 9, groupName: 'Nine', isOwner: false, isAdmin });

    openGroupsLink(send, [ 'groups', 'invite-friends', '9' ]);
    assert.equal(sent.filter(packet => packet instanceof packets.GetHabboGroupDetailsComposer).length, 1);

    onGroupInviteFriendsDetails(details(false));
    assert.equal(state().groupInviteFriends, undefined);
    assert.deepEqual(texts(), [ '${groups.result.3}' ]);

    openGroupsLink(send, [ 'groups', 'invite-friends', '9' ]);
    onGroupInviteFriendsDetails(details(true));
    assert.equal(state().groupInviteFriends?.groupName, 'Nine');

    inviteFriendToGroup(send, 9, 5);
    inviteFriendToGroup(send, 9, 5);
    assert.equal(state().groupInviteStates['9:5'], GROUP_INVITE_SENDING);
    assert.equal(sent.filter(packet => packet instanceof packets.InviteFriendToGroupComposer).length, 1);

    onGroupInviteResult({ groupId: 9, userId: 5, resultCode: 12 });
    assert.equal(state().groupInviteStates['9:5'], GROUP_INVITE_SENT);
});

await test('someone in the room is invited once until the answer', () => {
    const { send, sent } = setUp();
    const invites = () => sent.filter(packet => packet instanceof packets.InviteRoomUserToGroupComposer).length;

    openGroupsLink(send, [ 'groups', 'invite-room', '5' ]);
    openGroupsLink(send, [ 'groups', 'invite-room', '5' ]);
    openGroupsLink(send, [ 'groups', 'invite-room', 'x' ]);
    assert.equal(invites(), 1);

    onGroupInviteResult({ groupId: 9, userId: 5, resultCode: 0 });
    openGroupsLink(send, [ 'groups', 'invite-room', '5' ]);
    assert.equal(invites(), 2);
});

await test('the members window\'s invited page loses an invitation taken back, and other members do not touch it', () => {
    const { send, sent } = setUp();
    const member = { type: packets.GUILD_MEMBER_TYPE_INVITED, userId: 5, userName: 'Kim', figure: '', memberSince: '', invitationId: 1 };

    onGroupMembers(send, { groupId: 9, groupName: 'Nine', baseRoomId: 0, badgeCode: '', totalEntries: 1, entries: [ member ], allowedToManage: true, pageSize: 14, pageIndex: 0, searchType: 4, userNameFilter: '' });
    reloadGroupMembers(send, 9);
    state().updateGroupMember(9, { ...member, type: 2 });
    assert.equal(sent.filter(packet => packet instanceof packets.GetGuildMembersComposer).length, 0);
    assert.equal(state().members?.entries[0].type, packets.GUILD_MEMBER_TYPE_INVITED);

    onGroupInvitationActionResult(send, { invitationId: 1, groupId: 9, action: 2, resultCode: 0, stillPending: false, pendingCount: null, group: null });
    assert.deepEqual(plain(state().members?.entries), []);

    // Another login closes it, and stops what it was about to ask.
    resetGroupsOverview();
    assert.equal(state().members, undefined);
});

await test('a page of members that arrives takes over the filter being typed, which is not searched for', (t) => {
    t.mock.timers.enable({ apis: [ 'setTimeout' ] });

    const { send, sent } = setUp();
    const page = userNameFilter => ({ groupId: 9, groupName: 'Nine', baseRoomId: 0, badgeCode: '', totalEntries: 0, entries: [], allowedToManage: true, pageSize: 14, pageIndex: 0, searchType: 0, userNameFilter });
    const searches = () => plain(sent.filter(packet => packet instanceof packets.GetGuildMembersComposer).map(packet => packet.compose()));

    onGroupMembers(send, page(''));
    filterGroupMembers(send, 'ki');
    onGroupMembers(send, page(''));
    t.mock.timers.tick(1000);
    assert.deepEqual(searches(), []);

    filterGroupMembers(send, 'kim');
    t.mock.timers.tick(1000);
    assert.deepEqual(searches(), [ [ 9, 0, 'kim', 0 ] ]);
});
