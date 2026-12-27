/**
 * The friend bar's list, as the ids of the friends it holds. It holds only online friends and is
 * never sorted, so the order is the order they arrived in:
 *
 * - A `FriendListFragment` appends each online friend.
 * - A friend list update takes the removed ids out, then goes through the updated friends (one still
 *   online stays where it is, one gone offline leaves, one just come online goes to the front), then
 *   appends each added friend who is online and not held yet.
 *
 * Kept free of runtime imports so it can be tested under Node as it stands.
 */
import type { IMessengerFriend, IMessengerUpdate } from '@nitrodevco/nitro-packets';

/** As numbers, so this module needs no runtime import. */
const REMOVED = -1;
const UPDATED = 0;
const ADDED = 1;

/** Appends the fragment's online friends to the ones already held. */
export const friendBarAfterFragment = (ids: readonly number[], fragment: readonly IMessengerFriend[]): number[] => {
    const next = [ ...ids ];

    for (const friend of fragment) {
        if (friend.isOnline && !next.includes(friend.playerId)) next.push(friend.playerId);
    }

    return next;
};

/** Removals, then updates, then additions, as the parser groups them. */
export const friendBarAfterUpdates = (ids: readonly number[], updates: readonly IMessengerUpdate[]): number[] => {
    let next = [ ...ids ];

    for (const update of updates) {
        if (Number(update.actionType) === REMOVED) next = next.filter(id => id !== update.friendId);
    }

    for (const update of updates) {
        if ((Number(update.actionType) !== UPDATED) || !update.friend) continue;

        const held = next.includes(update.friend.playerId);

        if (update.friend.isOnline) {
            if (!held) next.unshift(update.friend.playerId);
        } else if (held) {
            next = next.filter(id => id !== update.friend?.playerId);
        }
    }

    for (const update of updates) {
        if ((Number(update.actionType) !== ADDED) || !update.friend) continue;

        if (update.friend.isOnline && !next.includes(update.friend.playerId)) next.push(update.friend.playerId);
    }

    return next;
};

/** Moves a friend to the front, if the bar holds them. */
export const friendBarMovedToFront = (ids: readonly number[], friendId: number): number[] =>
    (ids.includes(friendId) ? [ friendId, ...ids.filter(id => id !== friendId) ] : [ ...ids ]);

/** One of a friend's notifications on the bar. */
export interface FriendBarNotification {
    typeCode: number;
    message: string;
    /** Dropped once the friend's tab has been opened and closed again (`Token.viewOnce`). */
    viewOnce: boolean;
}

/** The playing game and finished game notification types. */
export const FRIEND_NOTIFICATION_PLAYING_GAME = 3;
export const FRIEND_NOTIFICATION_FINISHED_GAME = 4;

/**
 * Applies a notification: one of a type the friend already has replaces its message and `viewOnce`,
 * a new one is added, and a finished game takes the playing game notification away. Every type but
 * playing a game is shown once. Every type but a finished game moves the friend to the front, except
 * a playing game notification the friend already has, whose message is updated and nothing else.
 * `undefined` when the bar does not hold the friend.
 */
export const friendBarAfterNotification = (ids: readonly number[], notifications: readonly FriendBarNotification[], friendId: number, typeCode: number, message: string): { ids: number[]; notifications: FriendBarNotification[] } | undefined => {
    if (!ids.includes(friendId)) return undefined;

    const viewOnce = typeCode !== FRIEND_NOTIFICATION_PLAYING_GAME;
    const existing = notifications.find(notification => notification.typeCode === typeCode);

    let next = existing
        ? notifications.map(notification => ((notification === existing) ? { typeCode, message, viewOnce } : notification))
        : [ ...notifications, { typeCode, message, viewOnce } ];

    if (typeCode === FRIEND_NOTIFICATION_FINISHED_GAME) {
        next = next.filter(notification => (notification.typeCode !== FRIEND_NOTIFICATION_PLAYING_GAME) && (notification.typeCode !== FRIEND_NOTIFICATION_FINISHED_GAME));
    }

    if (existing && (typeCode === FRIEND_NOTIFICATION_PLAYING_GAME)) return { ids: [ ...ids ], notifications: next };

    return {
        ids: (typeCode !== FRIEND_NOTIFICATION_FINISHED_GAME) ? friendBarMovedToFront(ids, friendId) : [ ...ids ],
        notifications: next,
    };
};
