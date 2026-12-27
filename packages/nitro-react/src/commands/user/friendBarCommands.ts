/**
 * What the friend bar asks of the rest of the client, with the event log each action sends, and the
 * save of the bar's collapsed state.
 */
import { EventLogComposer, FindNewFriendsComposer, FollowFriendComposer, SetUIFlagsComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { UiFlagEnum, userStore } from '#base/context/user';

import { openMessengerConversation } from './messengerCommands';

const logFriendBarAction = (send: Send, action: string) => send(new EventLogComposer({ event: 'Navigation', data: 'Friend Bar', action, extraString: '', extraInt: 0 }));

export const followFriendFromBar = (send: Send, friendId: number) => {
    send(new FollowFriendComposer({ playerId: friendId }));
    logFriendBarAction(send, 'go.friendbar');
};

export const startFriendBarConversation = (send: Send, friendId: number) => {
    openMessengerConversation(send, friendId);
    logFriendBarAction(send, 'chat_btn_click');
};

/** The server answers with `FindFriendsProcessResult`. */
export const findNewFriends = (send: Send) => {
    send(new FindNewFriendsComposer({}));
    logFriendBarAction(send, 'find_friends_btn_click');
};

/** Saved to the account's UI flags. */
export const saveFriendBarExpanded = (send: Send, expanded: boolean) => send(new SetUIFlagsComposer({ flags: userStore.getState().setUiFlag(UiFlagEnum.FriendBarExpanded, expanded) }));
