import {
    AcceptFriendResultMessage,
    ConsoleMessageHistoryMessage,
    FindFriendsProcessResultMessage,
    FollowFriendErrorCodeType,
    FollowFriendFailedMessage,
    FriendListErrorCodeType,
    FriendListFragmentMessage,
    FriendListUpdateComposer,
    FriendListUpdateMessage,
    FriendRequestsMessage,
    GetFriendRequestsComposer,
    HabboGroupDetailsMessage,
    HabboSearchResultMessage,
    InstantMessageErrorMessage,
    MessengerErrorMessage,
    MessengerInitMessage,
    MiniMailNewMessage,
    MiniMailUnreadCountMessage,
    NewConsoleMessageMessage,
    NewFriendRequestMessage,
    RoomInviteErrorMessage,
    RoomInviteMessage,
} from '@nitrodevco/nitro-packets';

import { addMessengerConsoleMessage, addMessengerInstantMessageError, addMessengerRoomInvite, friendRequestAcceptFailed, goToRoom, highlightFriendListTab, loadMessengerHistory, notifyFriendOnline, playMessengerMessageReceivedSound, setMessengerOnlineStatus } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { messengerStore } from '#base/context/messenger';
import { configBoolean, systemStore } from '#base/context/system';
import { userStore } from '#base/context/user';

import { on, subscribeAll } from '../packetSubscriptions';

/**
 * The text for a friend list error code, for a rejected friend request and a `MessengerError` alike.
 * Flash switches on `errorCode - 1`, so its `case 0` is code 1. Checked against Flash by
 * `scripts/drift/constants.py`.
 */
const FRIEND_LIST_ERRORS: Record<number, string> = {
    [FriendListErrorCodeType.YouHitFriendLimit]: 'friendlist.error.friendlistownlimit',
    [FriendListErrorCodeType.TheyHitFriendLimit]: 'friendlist.error.friendlistlimitofrequester',
    [FriendListErrorCodeType.FriendRequestsDisabled]: 'friendlist.error.friend_requests_disabled',
    [FriendListErrorCodeType.FriendRequestNotFound]: 'friendlist.error.requestnotfound',
    [FriendListErrorCodeType.BlockedByThem]: 'friendlist.error.blocked_by_them',
    [FriendListErrorCodeType.BlockedByYou]: 'friendlist.error.blocked_by_you',
};

const friendListAlert = (title: string, message: string) => systemStore.getState().showSimpleAlert({ caption: title, message });

/** An unknown code is shown raw, as in Flash. */
const showFriendListError = (errorCode: number, clientMessageId: number = 0) => {
    const { getLocalizationValue } = systemStore.getState();
    const key = FRIEND_LIST_ERRORS[errorCode];

    friendListAlert(getLocalizationValue('friendlist.alert.title'), key ? getLocalizationValue(key) : `Received messenger error: msg: ${clientMessageId}, errorCode: ${errorCode}`);
};

/** How often the friend list is asked for again, in milliseconds. */
const FRIEND_LIST_UPDATE_INTERVAL_MS = 1000000;

const miniMailEnabled = () => configBoolean('client.minimail.embed.enabled');

/**
 * The friend list and the messenger console. The friend data lives in the user store because the
 * room widgets read it too. Mini mail's unread count is kept only while
 * `client.minimail.embed.enabled`.
 */
export const registerMessengerHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const { setFriendLimits, setFriendCategories, processFriends, processFriendUpdates, processFriendRequests, replaceFriendRequests, setSearchResults } = userStore.getState();
    let updateTimer: ReturnType<typeof setInterval> | undefined;

    const unsubscribe = subscribeAll(subscribe, [
        on(AcceptFriendResultMessage, (data) => {
            for (const failure of data.failures) {
                friendRequestAcceptFailed(failure.playerId);
                showFriendListError(failure.errorCode);
            }
        }),

        on(FindFriendsProcessResultMessage, (data) => {
            const { showAlert, getLocalizationValue } = systemStore.getState();
            const title = data.success ? 'friendbar.find.success.title' : 'friendbar.find.error.title';
            const text = data.success ? 'friendbar.find.success.text' : 'friendbar.find.error.text';

            showAlert(getLocalizationValue(title, title), getLocalizationValue(text, text));
        }),

        on(FollowFriendFailedMessage, (data) => {
            const { getLocalizationValue } = systemStore.getState();

            let errorText = '';

            switch (data.errorCode) {
                case FollowFriendErrorCodeType.NotFriend:
                    errorText = 'friendlist.followerror.notfriend';
                    break;
                case FollowFriendErrorCodeType.Offline:
                    errorText = 'friendlist.followerror.offline';
                    break;
                case FollowFriendErrorCodeType.HotelView:
                    errorText = 'friendlist.followerror.hotelview';
                    break;
                case FollowFriendErrorCodeType.Prevented:
                    errorText = 'friendlist.followerror.prevented';
                    break;
            }

            friendListAlert(getLocalizationValue('friendlist.alert.title'), errorText ? getLocalizationValue(errorText) : `Unknown follow friend error ${data.errorCode}`);
        }),

        on(FriendListFragmentMessage, (data) => {
            if (!data.fragment.length) return;

            processFriends(data.fragment);
        }),

        on(FriendListUpdateMessage, (data) => {
            if (data.friendCategories) setFriendCategories(data.friendCategories);

            // Tell the messenger when a friend's online flag flips.
            const { friends } = userStore.getState();

            for (const update of data.updates ?? []) {
                if (!update.friend) continue;

                const previous = friends[update.friend.playerId];
                const wasOnline = previous?.isOnline ?? false;

                if (wasOnline !== update.friend.isOnline) setMessengerOnlineStatus(send, update.friend.playerId, update.friend.isOnline);

                if (!wasOnline && update.friend.isOnline) highlightFriendListTab('friends');

                // Only a friend already listed is announced, not a new one.
                if (previous && !previous.isOnline && update.friend.isOnline) notifyFriendOnline(update.friend);
            }

            if (data.updates && data.updates.length > 0) processFriendUpdates(data.updates);
        }),

        // The list is replaced, even by an empty one.
        on(FriendRequestsMessage, (data) => {
            replaceFriendRequests(data.requests);

            if (data.requests.length > 0) highlightFriendListTab('requests');
        }),

        on(HabboSearchResultMessage, data => setSearchResults(data.friends, data.others)),

        on(MessengerErrorMessage, data => showFriendListError(data.errorCode, data.clientMessageId)),

        on(MessengerInitMessage, (data) => {
            setFriendLimits(data.userFriendLimit, data.normalFriendLimit, data.extendedFriendLimit);

            if (data.friendCategories) setFriendCategories(data.friendCategories);

            // Started once, by the first init.
            updateTimer ??= setInterval(() => send(new FriendListUpdateComposer({})), FRIEND_LIST_UPDATE_INTERVAL_MS);

            // The requests waiting since the last session come only when asked; `NewFriendRequest`
            // brings just the ones sent live.
            send(new GetFriendRequestsComposer({}));
        }),

        on(NewFriendRequestMessage, (data) => {
            processFriendRequests([ data.request ]);
            highlightFriendListTab('requests');
        }),

        on(NewConsoleMessageMessage, data => addMessengerConsoleMessage(send, data)),

        on(ConsoleMessageHistoryMessage, data => loadMessengerHistory(data.chatId, data.messages)),

        on(InstantMessageErrorMessage, data => addMessengerInstantMessageError(send, data.playerId, data.errorCode, data.message)),

        on(RoomInviteMessage, data => addMessengerRoomInvite(send, data.senderId, data.message)),

        // A group chat's follow goes to the group's room.
        on(HabboGroupDetailsMessage, (data) => {
            if (!messengerStore.getState().followingToGroupRoom) return;

            messengerStore.getState().setFollowingToGroupRoom(false);
            goToRoom(send, data.data.roomId);
        }),

        on(MiniMailNewMessage, () => {
            if (!miniMailEnabled()) return;

            messengerStore.getState().addMiniMailUnread();
            playMessengerMessageReceivedSound();
        }),
        on(MiniMailUnreadCountMessage, (data) => {
            if (miniMailEnabled()) messengerStore.getState().setMiniMailUnreadCount(data.unreadCount);
        }),

        // Shown raw, the recipients joined as Flash joins them.
        on(RoomInviteErrorMessage, (data) => {
            friendListAlert(systemStore.getState().getLocalizationValue('friendlist.alert.title'), `Received room invite error: errorCode: ${data.errorCode}, recipients: ${data.failedRecipients.join(', ')}`);
        }),
    ]);

    return () => {
        unsubscribe();
        clearInterval(updateTimer);
    };
};
