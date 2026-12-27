/**
 * What the help window sends (`HabboHelp`): sanction and report status requests, whose answers open
 * their own windows; the report entry points, which set who or what is reported and open the help
 * window on their step (`HelpReportEntry`); and the submit.
 *
 * A user report first ignores and unfriends the reported user (except topic 21). A bullying report
 * then goes to the guardians when `guides.enabled` and `guardians.enabled` are on; anything else is
 * a `CallForHelpComposer` with the ticked chat lines (user id and text per line). Room, messenger
 * and photo reports each send their own.
 */
import { AppealCfhComposer, CallForHelpComposer, CallForHelpFromForumMessageComposer, CallForHelpFromForumThreadComposer, CallForHelpFromIMComposer, CallForHelpFromPhotoComposer, ChatReviewSessionCreateComposer, GetCfhMyReportStatusComposer, GetMySanctionStatusComposer, ICallForHelpTopic, IgnoreUserComposer, RemoveFriendComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { HelpReportEntry, helpStore } from '#base/context/help';
import { getRoom } from '#base/context/room';
import { configBoolean, systemStore } from '#base/context/system';
import { userStore } from '#base/context/user';

const TOPICS_WITHOUT_IGNORE_AND_UNFRIEND = [ 21 ];

/** The topic that goes to the guardians. */
const BULLYING_TOPIC_NAME = 'bullying';

/** The avatar menu's report. */
export const reportUser = (userId: number) => {
    helpStore.getState().setReportedUserId(userId);
    systemStore.getState().showWindow('help', { entry: 'user', openedAt: performance.now() });
};

/** A room report has no user. */
export const reportRoom = (roomId: number, roomName: string) => {
    helpStore.getState().setReportedRoomId(roomId);
    helpStore.getState().setReportedRoomName(roomName);
    helpStore.getState().setReportedUserId(-1);
    systemStore.getState().showWindow('help', { entry: 'room', openedAt: performance.now() });
};

/** The messenger's report of a conversation. */
export const reportUserFromIM = (userId: number) => {
    helpStore.getState().setReportedUserId(userId);
    systemStore.getState().showWindow('help', { entry: 'im', openedAt: performance.now() });
};

export const requestSanctionStatus = (send: Send) => send(new GetMySanctionStatusComposer({}));

export const requestCfhReportsStatus = (send: Send) => send(new GetCfhMyReportStatusComposer({}));

/** Oldest first. */
export const collectSelectedChatEntries = (): (number | string)[] => helpStore.getState().chatItems
    .filter(item => item.selected)
    .flatMap(item => [ item.userId, item.text ]);

/** The photo's sender, their name, the extra data id and wall item, in the room the user is in. */
export const reportPhoto = (senderId: number, senderName: string, extraDataId: string, roomObjectId: number) => {
    helpStore.getState().setReportedRoomId(getRoom()?.roomId ?? -1);
    helpStore.getState().setReportedUserId(senderId);
    helpStore.getState().setReportedPhoto(senderName, roomObjectId, extraDataId);
    systemStore.getState().showWindow('help', { entry: 'photo', openedAt: performance.now() });
};

/** A group forum's thread; no user. */
export const reportGroupForumThread = (groupId: number, threadId: number) => {
    helpStore.getState().setReportedForumPost(groupId, threadId, -1);
    systemStore.getState().showWindow('help', { entry: 'thread', openedAt: performance.now() });
};

/** A group forum's message. */
export const reportGroupForumMessage = (groupId: number, threadId: number, messageId: number) => {
    helpStore.getState().setReportedForumPost(groupId, threadId, messageId);
    systemStore.getState().showWindow('help', { entry: 'message', openedAt: performance.now() });
};

/** A group chat's sender id is the start of its name. */
export const collectSelectedImEntries = (userId: number): (number | string)[] => (helpStore.getState().imItems.find(([ chatId ]) => chatId === userId)?.[1] ?? [])
    .filter(item => item.selected)
    .flatMap(item => [ (item.userId < 0) ? Number(item.userName.split(':')[0]) : item.userId, item.text ]);

/**
 * A reported user not among `listedUserIds` is forgotten, room and all. Returns whether anybody is
 * listed.
 */
export const forgetUnlistedReportedUser = (listedUserIds: number[]): boolean => {
    const help = helpStore.getState();

    if (!listedUserIds.includes(help.reportedUserId)) {
        help.setReportedUserId(-1);
        help.setReportedRoomId(-1);
    }

    return listedUserIds.length > 0;
};

/**
 * A user report needs a listed user with chat lines and holds the chat purges; a photo report needs
 * its sender; a messenger report holds the messenger purges and needs messages. Returns the alert to
 * close the window with when the report cannot go on.
 */
export const startHelpReport = (entry: HelpReportEntry | undefined, listedUserIds: number[]): string | undefined => {
    const help = helpStore.getState();

    help.deselectChatItems();

    if (entry === 'user') {
        if (!forgetUnlistedReportedUser(listedUserIds) || (helpStore.getState().reportedUserId <= 0)) return 'help.cfh.error.no_user_data';

        help.setHoldPurges(true);
    }

    if ((entry === 'photo') && (help.reportedUserId === -1)) return 'guide.bully.request.usermissing';

    if (entry === 'im') {
        help.setImHoldPurges(true);

        const { imItems, reportedUserId } = helpStore.getState();

        if (!(imItems.find(([ chatId ]) => chatId === reportedUserId)?.[1].length)) return 'help.cfh.error.no_user_data';
    }

    return undefined;
};

export const selectHelpReportedUser = (userId: number, roomId: number) => {
    helpStore.getState().setReportedUserId(userId);
    helpStore.getState().setReportedRoomId(roomId);
};

/** Holds the chat purges, which nothing lets go again. Returns whether a user is picked. */
export const confirmHelpReportedUser = (): boolean => {
    const help = helpStore.getState();

    if (help.reportedUserId === -1) return false;

    help.setHoldPurges(true);

    return true;
};

/** Ticking a line from another room reports that room. */
export const toggleHelpChatLine = (index: number) => {
    const help = helpStore.getState();
    const item = help.chatItems.find(entry => entry.index === index);

    if (!item) return;

    if (!item.selected && (item.roomId !== help.reportedRoomId)) help.setReportedRoomId(item.roomId);

    help.setChatItemSelected(index, !item.selected);
};

export const toggleHelpImLine = (index: number) => {
    const { imItems, reportedUserId, setImItemSelected } = helpStore.getState();
    const item = imItems.find(([ chatId ]) => chatId === reportedUserId)?.[1].find(line => line.index === index);

    if (item) setImItemSelected(reportedUserId, index, !item.selected);
};

/** Whether this report would send any lines. */
export const hasSelectedHelpLines = (entry: HelpReportEntry | undefined): boolean =>
    ((entry === 'im') ? collectSelectedImEntries(helpStore.getState().reportedUserId) : collectSelectedChatEntries()).length > 0;

const ignoreAndUnfriendReportedUser = (send: Send, topicId: number) => {
    const reportedUserId = helpStore.getState().reportedUserId;

    if ((reportedUserId <= 0) || TOPICS_WITHOUT_IGNORE_AND_UNFRIEND.includes(topicId)) return;

    send(new IgnoreUserComposer({ userId: reportedUserId }));

    if (userStore.getState().friends[reportedUserId]) send(new RemoveFriendComposer({ playerIds: [ reportedUserId ] }));
};

/** By the reporting mode the window was opened in. */
export const submitCallForHelp = (send: Send, message: string, topic: ICallForHelpTopic, toGuardians: boolean, entry?: HelpReportEntry) => {
    const { reportedUserId, reportedRoomId } = helpStore.getState();

    ignoreAndUnfriendReportedUser(send, topic.id);

    if (entry === 'im') {
        send(new CallForHelpFromIMComposer({ message, topicId: topic.id, reportedUserId, chatEntries: collectSelectedImEntries(reportedUserId), name: '', email: '' }));

        return;
    }

    if (entry === 'photo') {
        const { reportedExtraDataId, reportedRoomObjectId } = helpStore.getState();

        send(new CallForHelpFromPhotoComposer({ extraDataId: reportedExtraDataId, roomId: reportedRoomId, reportedUserId, topicId: topic.id, roomObjectId: reportedRoomObjectId, name: '', email: '' }));

        return;
    }

    if (entry === 'thread') {
        const { reportedGroupId, reportedThreadId } = helpStore.getState();

        send(new CallForHelpFromForumThreadComposer({ groupId: reportedGroupId, threadId: reportedThreadId, topicId: topic.id, message, name: '', email: '' }));

        return;
    }

    if (entry === 'message') {
        const { reportedGroupId, reportedThreadId, reportedMessageId } = helpStore.getState();

        send(new CallForHelpFromForumMessageComposer({ groupId: reportedGroupId, threadId: reportedThreadId, messageId: reportedMessageId, topicId: topic.id, message, name: '', email: '' }));

        return;
    }

    if (entry === 'room') {
        send(new CallForHelpComposer({ message, topicId: topic.id, reportedUserId: -1, roomId: reportedRoomId, chatEntries: [], name: '', email: '' }));

        return;
    }

    if (toGuardians && (topic.name === BULLYING_TOPIC_NAME) && configBoolean('guides.enabled') && configBoolean('guardians.enabled')) {
        send(new ChatReviewSessionCreateComposer({ reportedUserId, roomId: reportedRoomId }));

        return;
    }

    send(new CallForHelpComposer({ message, topicId: topic.id, reportedUserId, roomId: reportedRoomId, chatEntries: collectSelectedChatEntries(), name: '', email: '' }));
};

/** Appeals a closed report's outcome. */
export const appealCfhReport = (send: Send, reportId: number) => send(new AppealCfhComposer({ reportId }));
