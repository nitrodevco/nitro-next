/**
 * The moderation tool's requests and actions (`moderation`): user and room info, chatlogs, room
 * visits, mod actions and sanctions, room cautions, messages, and the call for help queue.
 */
import type { ModeratorInitMessageType } from '@nitrodevco/nitro-packets';
import {
    CloseIssueDefaultActionComposer,
    CloseIssuesComposer,
    DefaultSanctionComposer,
    FollowFriendComposer,
    GetCfhChatlogComposer,
    GetGuestRoomComposer,
    GetModeratorRoomInfoComposer,
    GetModeratorUserInfoComposer,
    GetRoomChatlogComposer,
    GetRoomVisitsComposer,
    GetUserChatlogComposer,
    ModAlertComposer,
    ModBanComposer,
    ModerateRoomComposer,
    ModeratorActionComposer,
    ModKickComposer,
    ModMessageComposer,
    ModMuteComposer,
    ModToolPreferencesComposer,
    ModToolSanctionComposer,
    ModTradingLockComposer,
    PickIssuesComposer,
    ReleaseIssuesComposer,
} from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { MOD_CHATLOG_ROOM, ModerationIssueSends, moderationIssueStore } from '#base/context/moderation';
import { configString } from '#base/context/system';

/** Not taken from an issue: the composers then leave the issue id out. */
const NO_ISSUE = -1;

/** The topic of a message not tied to a call-for-help topic. */
const NO_TOPIC = -999;

export interface ModActionDefinition {
    actionId: number;
    name: string;
    actionType: number;
    sanctionTypeId: number;
    actionLengthHours: number;
}

/** In the order of the action drop menu. */
export const MOD_ACTIONS: readonly ModActionDefinition[] = [
    { actionId: 1, name: 'Alert', actionType: 1, sanctionTypeId: 1, actionLengthHours: 0 },
    { actionId: 2, name: 'Mute 1h', actionType: 2, sanctionTypeId: 2, actionLengthHours: 0 },
    { actionId: 3, name: 'Ban 18h', actionType: 3, sanctionTypeId: 3, actionLengthHours: 0 },
    { actionId: 4, name: 'Ban 7 days', actionType: 3, sanctionTypeId: 4, actionLengthHours: 0 },
    { actionId: 5, name: 'Ban 30 days (step 1)', actionType: 3, sanctionTypeId: 5, actionLengthHours: 0 },
    { actionId: 7, name: 'Ban 30 days (step 2)', actionType: 3, sanctionTypeId: 7, actionLengthHours: 0 },
    { actionId: 6, name: 'Ban 100 years', actionType: 3, sanctionTypeId: 6, actionLengthHours: 0 },
    { actionId: 106, name: 'Ban avatar-only 100 years', actionType: 3, sanctionTypeId: 6, actionLengthHours: 0 },
    { actionId: 101, name: 'Kick', actionType: 4, sanctionTypeId: 0, actionLengthHours: 0 },
    { actionId: 102, name: 'Lock trade 1 week', actionType: 5, sanctionTypeId: 0, actionLengthHours: 168 },
    { actionId: 104, name: 'Lock trade permanent', actionType: 5, sanctionTypeId: 0, actionLengthHours: 876000 },
    { actionId: 105, name: 'Message', actionType: 6, sanctionTypeId: 0, actionLengthHours: 0 },
];

/**
 * The index in `MOD_ACTIONS` that `cfh.topic_id.to.sanction_type_id` (`topic=actionId,...`) gives a
 * topic, a topic it lacks taking topic 0's. -1 when that is none either, and `current` when the
 * action is not in the menu.
 */
export const modActionForTopic = (topicId: number, current: number): number => {
    const entries = configString('cfh.topic_id.to.sanction_type_id').split(',').map(entry => entry.split('=').map(part => parseInt(part, 10)));
    const actionIdOf = (topic: number) => entries.find(entry => (entry.length === 2) && (entry[0] === topic))?.[1];
    const actionId = actionIdOf(topicId) || actionIdOf(0);

    if (!actionId) return -1;

    const index = MOD_ACTIONS.findIndex(action => action.actionId === actionId);

    return (index < 0) ? current : index;
};

/** 0 is caution, 1 caution and kick, 3 message, 4 message and kick. */
const roomActionType = (caution: boolean, kick: boolean) => (kick ? (caution ? 1 : 4) : (caution ? 0 : 3));

/** For the issue store's picks and releases. */
export const moderationIssueSends = (send: Send): ModerationIssueSends => ({
    pick: (issueIds, retryEnabled, retryCount, message) => send(new PickIssuesComposer({ issueIds, retryEnabled, retryCount, message })),
    release: issueIds => send(new ReleaseIssuesComposer({ issueIds })),
});

/** For a user info window and an issue handler's players. */
export const requestModeratorUserInfo = (send: Send, userId: number) => send(new GetModeratorUserInfoComposer({ userId }));

export const requestModeratorRoomInfo = (send: Send, roomId: number) => send(new GetModeratorRoomInfoComposer({ roomId }));

export const requestRoomVisits = (send: Send, userId: number) => send(new GetRoomVisitsComposer({ userId }));

/** A room's chatlog (`MOD_CHATLOG_ROOM`) or a user's. */
export const requestModerationChatlog = (send: Send, type: number, id: number) => send((type === MOD_CHATLOG_ROOM) ? new GetRoomChatlogComposer({ roomType: 0, roomId: id }) : new GetUserChatlogComposer({ userId: id }));

/** The issue's chatlog. */
export const requestCfhChatlog = (send: Send, issueId: number) => send(new GetCfhChatlogComposer({ issueId }));

/** A chatlog's or room visit's room link: forwards to the room without entering. */
export const forwardToModeratedRoom = (send: Send, roomId: number) => send(new GetGuestRoomComposer({ roomId, enterRoom: false, roomForward: true }));

/** The classification list's "visit room" follows the player. */
export const followModeratedUser = (send: Send, userId: number) => send(new FollowFriendComposer({ playerId: userId }));

/** The sanction an account would get for a topic. For an issue's reported player, `accountId` is -1. */
export const requestSanctionData = (send: Send, issueId: number, accountId: number, topicId: number) => send(new ModToolSanctionComposer({ issueId, accountId, topicId }));

/** A user's default sanction for the topic. */
export const requestUserSanction = (send: Send, userId: number, topicId: number) => requestSanctionData(send, NO_ISSUE, userId, topicId);

export const giveDefaultSanction = (send: Send, userId: number, topicId: number, message: string, issueId = NO_ISSUE) => send(new DefaultSanctionComposer({ userId, topicId, message, issueId }));

/**
 * Sends the action's message. Alert, ban and kick need the init's permissions, and a message needs
 * text. Returns the reason it was refused, or undefined once sent.
 */
export const sendModAction = (send: Send, init: ModeratorInitMessageType, action: ModActionDefinition, userId: number, topicId: number, message: string, issueId = NO_ISSUE): string | undefined => {
    const base = { userId, message, topicId, issueId };

    switch (action.actionType) {
        case 1:
            if (!init.alertPermission) return 'You have insufficient permissions.';
            send(new ModAlertComposer(base));
            break;
        case 2:
            send(new ModMuteComposer(base));
            break;
        case 3:
            if (!init.banPermission) return 'You have insufficient permissions.';
            send(new ModBanComposer({ ...base, sanctionTypeId: action.sanctionTypeId, avatarOnly: action.actionId === 106 }));
            break;
        case 4:
            if (!init.kickPermission) return 'You have insufficient permissions.';
            send(new ModKickComposer(base));
            break;
        case 5:
            send(new ModTradingLockComposer({ userId, message, lengthMinutes: action.actionLengthHours * 60, topicId, issueId }));
            break;
        case 6:
            if (!message) return 'Please write a message to user.';
            send(new ModMessageComposer(base));
            break;
    }

    return undefined;
};

export const sendModMessage = (send: Send, userId: number, message: string, issueId = NO_ISSUE) => send(new ModMessageComposer({ userId, message, topicId: NO_TOPIC, issueId }));

/** Sends the action, and the room's lock, rename and kick when any is ticked. */
export const sendRoomModeration = (send: Send, flatId: number, caution: boolean, message: string, checks: { kick: boolean; lock: boolean; changeName: boolean }) => {
    send(new ModeratorActionComposer({ actionType: roomActionType(caution, checks.kick), message, extra: '' }));

    if (checks.lock || checks.changeName || checks.kick) send(new ModerateRoomComposer({ roomId: flatId, lockDoor: checks.lock, changeName: checks.changeName, kickUsers: checks.kick }));
};

/** One tab that every housekeeping link reuses. */
const HOUSEKEEPING_WINDOW = 'housekeeping';

/**
 * Opens the hotel's housekeeping page: the URL configured under `urlKey` with the name or id
 * appended. The keys are `habboinfotool.url` (a user), `moderatoractionlog.url` (their sanctions),
 * `identityinformationtool.url` (their identity) and `roomadmin.url` (a room). Unlike Flash, which
 * opens the bare name as a relative address, nothing opens when no page is configured.
 */
export const openHousekeepingPage = (urlKey: string, param: string) => {
    const url = configString(urlKey);

    if (url.length) window.open(url + param, HOUSEKEEPING_WINDOW);
};

/** Closes every issue of the bundle with a resolution. */
export const closeModerationIssues = (send: Send, issueIds: number[], closeReason: number) => send(new CloseIssuesComposer({ issueIds, closeReason }));

/** Closes the issue with its default sanction, and the bundle's others with it. */
export const closeModerationIssueWithDefaultAction = (send: Send, issueId: number, issueIds: number[]) => send(new CloseIssueDefaultActionComposer({ issueId, otherIssueIds: issueIds.filter(x => x !== issueId), topicId: -1 }));

/** The issue handler's place, kept and sent. */
export const saveModerationToolPreferences = (send: Send, preferences: { x: number; y: number; width: number; height: number }) => {
    moderationIssueStore.getState().setPreferences(preferences);
    send(new ModToolPreferencesComposer({ windowX: preferences.x, windowY: preferences.y, windowWidth: preferences.width, windowHeight: preferences.height }));
};

export const pickModerationBundle = (send: Send, bundleId: number, message: string) => moderationIssueStore.getState().pickBundle(bundleId, message, moderationIssueSends(send));

/** The next bundle in line. */
export const autoPickModerationBundle = (send: Send, message: string) => moderationIssueStore.getState().autoPick(message, moderationIssueSends(send));

export const releaseModerationBundle = (send: Send, bundleId: number) => moderationIssueStore.getState().releaseBundle(bundleId, moderationIssueSends(send));

/** Every bundle the moderator holds. */
export const releaseAllModerationBundles = (send: Send, userId: number) => moderationIssueStore.getState().releaseAll(userId, moderationIssueSends(send));
