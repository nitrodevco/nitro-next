/**
 * The help window, a modal dialog showing one container at a time (`TopicsFlowHelpController`,
 * `topics_flow_help_xml`).
 *
 * A user report goes: pick a user who has chat history, tick their lines, pick a category and topic,
 * write the message, then check the summary and send. A line ticked from another room makes that
 * room the reported one.
 */
import type { ICallForHelpTopic } from '@nitrodevco/nitro-packets';
import { useEffect, useState } from 'react';

import { confirmHelpReportedUser, forgetUnlistedReportedUser, hasSelectedHelpLines, requestCfhReportsStatus, requestSanctionStatus, selectHelpReportedUser, startHelpReport, submitCallForHelp, toggleHelpChatLine, toggleHelpImLine } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { HelpReportEntry, HelpUserItem, useHelpStore } from '#base/context/help';
import { useConfigBoolean, useConfigValue, useTranslation, useWindowActions } from '#base/context/system';
import { useOwnUserId } from '#base/context/user';
import { ModalDialog, TemplateBindings, TemplateItem, TemplateWindow, TemplateWindows, useTemplateFrame } from '#base/theme';
import { openHabboMainPage } from '#base/utils';
import { AvatarImageWidgetHead } from '#base/views/shared/AvatarImageWidgetHead';

import { HelpMessageInput } from './HelpMessageInput';

const TEMPLATE = 'habbo-help-com/topics_flow_help_xml';

const CONTAINERS = [ 'start_container', 'help_container', 'users_container', 'user', 'reason_container', 'message_container', 'chat_container', 'back_button', 'summary_container' ];
const REQUIRES_CONTINUE_BUTTON = [ 'users_container', 'message_container', 'chat_container' ];
const REQUIRES_USER_DATA = [ 'reason_container', 'message_container', 'chat_container', 'summary_container' ];

const UNLAWFUL_CATEGORIES = [ 'unlawful_activity' ];

/** The most characters `help_message` takes. */
const FIELD_MAX_CHARS = 253;
/** `help_message`'s height in the message container. */
const HELP_MESSAGE_HEIGHT = 220;
/** `help.cfh.length.minimum`'s default. */
const MESSAGE_MINIMUM_LENGTH_DEFAULT = 15;

type Container = 'start_container' | 'help_container' | 'users_container' | 'reason_container' | 'topic_container' | 'message_container' | 'chat_container' | 'summary_container';

/** Grows a list item's text to its lines plus 5, and the item to hold it. */
const fitListText = (textName: string, extra: number) => ({ find, root }: TemplateWindows) => {
    const text = find(textName);
    const item = root();

    if (!text || !item) return;

    if (text.height < text.textHeight) text.setHeight(text.textHeight + 5);

    if (item.height < (text.height + (text.y * 2) + extra)) item.setHeight(text.height + (text.y * 2) + extra);
};

/** The topic of the room report's one button (`help.cfh.topic.34`). */
const ROOM_REPORT_TOPIC_ID = 34;
const ROOM_REPORT_TOPIC_NAME = 'inappropiate_room_group_event';

export interface HelpViewProps {
    /** The report that opened the window; the start page when there is none. */
    entry?: HelpReportEntry;
    onClose: () => void;
}

/** Where each entry opens. */
const firstContainer = (entry: HelpReportEntry | undefined): Container => {
    switch (entry) {
        case 'user':
        case 'im':
            return 'chat_container';
        case 'room':
        case 'photo':
        case 'thread':
        case 'message':
            return 'reason_container';
        default:
            return 'start_container';
    }
};

export const HelpView = ({ entry, onClose }: HelpViewProps) => {
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const { showAlert } = useWindowActions();
    const zendeskUrl = useConfigValue<string>('zendesk.url');
    const faqUrl = useConfigValue<string>('cfh.faq.url');
    const reportsStatusEnabled = useConfigBoolean('my.reports.status.enabled');
    const minimumLength = useConfigValue<number>('help.cfh.length.minimum') ?? MESSAGE_MINIMUM_LENGTH_DEFAULT;
    const frame = useTemplateFrame({ id: 'help_topics_flow', modal: true, rememberPosition: false, resizeDirection: 'none', onClose });
    const ownUserId = useOwnUserId();
    const users = useHelpStore(x => x.users);
    const chatItems = useHelpStore(x => x.chatItems);
    const categories = useHelpStore(x => x.callForHelpCategories);
    const reportedUserId = useHelpStore(x => x.reportedUserId);
    const reportedRoomName = useHelpStore(x => x.reportedRoomName);
    const storedReportedUserName = useHelpStore(x => x.reportedUserName);
    const imItems = useHelpStore(x => x.imItems);
    const [ container, setContainer ] = useState<Container>(() => firstContainer(entry));
    /** The category picked; `room_report` for a room report. */
    const [ categoryName, setCategoryName ] = useState(() => ((entry === 'room') ? 'room_report' : ''));
    /** What the reason list holds: the room report's one button until the categories are listed. */
    const [ roomReportButton, setRoomReportButton ] = useState(entry === 'room');
    const [ topic, setTopic ] = useState<ICallForHelpTopic | undefined>(undefined);
    const [ message, setMessage ] = useState('');

    const alert = (key: string) => showAlert(t('generic.alert.title'), t(key), { modal: true });

    /**
     * The users who said something the chat registry kept: the reported user first, then the others
     * newest first.
     */
    const withLines = users.filter(user => chatItems.some(item => item.userId === user.userId)).reverse();
    const listedUsers = [ ...withLines.filter(user => user.userId === reportedUserId), ...withLines.filter(user => user.userId !== reportedUserId) ];
    const reportedUser = users.find(user => user.userId === reportedUserId);
    /** The registry's name, or the one the report came with. */
    const reportedUserName = reportedUser?.userName ?? storedReportedUserName;

    /** A reported user who is not listed is forgotten. */
    const listUsers = (): boolean => forgetUnlistedReportedUser(listedUsers.map(user => user.userId));

    // Starts the entry's report, and closes the window again with an alert when it cannot go on.
    useEffect(() => {
        const error = startHelpReport(entry, listedUsers.map(user => user.userId));

        if (!error) return;

        alert(error);
        onClose();
        // Once, as the window opens.
    }, []);

    const showUsers = () => {
        if (listUsers()) setContainer('users_container');
        else alert('help.cfh.error.nochathistory');
    };

    const selectUser = (user: HelpUserItem) => selectHelpReportedUser(user.userId, user.roomId);

    /** The reported user's lines (every line with nobody reported), never the user's own. */
    const chatLines = chatItems.filter(item => ((reportedUserId > 0) ? (item.userId === reportedUserId) : true) && (item.userId !== ownUserId));
    /** The reported conversation's messages. */
    const imLines = imItems.find(([ chatId ]) => chatId === reportedUserId)?.[1] ?? [];

    const showReasons = () => {
        setRoomReportButton(false);
        setContainer('reason_container');
    };

    /** Lists the category's topics in the reason list, if it has any. */
    const showTopics = (name: string) => {
        setCategoryName(name);

        const topics = categories.find(category => category.name === name)?.topics;

        if (topics?.length) setContainer('topic_container');
    };

    const pickTopic = (picked: ICallForHelpTopic) => {
        setTopic(picked);
        setContainer('message_container');
    };

    /** `verifyMessage`. Flash hides the unlawful fields on every `showContainer`, so they are always empty here. */
    const verifyMessage = (): boolean => {
        if (UNLAWFUL_CATEGORIES.includes(categoryName)) {
            alert('help.emergency.main.step.one.description');

            return false;
        }

        if (!message) {
            alert('help.cfh.error.nomsg');

            return false;
        }

        if (message.length < minimumLength) {
            alert('help.cfh.error.msgtooshort');

            return false;
        }

        return true;
    };

    const onBack = () => {
        switch (container) {
            case 'reason_container':
                setContainer('chat_container');
                break;
            case 'topic_container':
            case 'message_container':
                showReasons();
                break;
            case 'chat_container':
                if (listUsers()) setContainer('users_container');
                else setContainer('start_container');
                break;
            case 'summary_container':
                setContainer('message_container');
                break;
            default:
                setContainer('start_container');
        }
    };

    const onContinue = () => {
        switch (container) {
            case 'users_container':
                if (!confirmHelpReportedUser()) {
                    alert('guide.bully.request.usermissing');
                    break;
                }

                setContainer('chat_container');
                break;
            case 'message_container':
                if (verifyMessage()) setContainer('summary_container');
                break;
            case 'chat_container':
                // Checks the lines that would be sent for this mode.
                if (!hasSelectedHelpLines(entry)) {
                    alert('help.cfh.error.chatmissing');
                    break;
                }

                showReasons();
                break;
            default:
                setContainer('start_container');
        }
    };

    const onSubmit = () => {
        if (!topic) {
            alert('help.cfh.error.notopic');

            return;
        }

        submitCallForHelp(send, message, topic, true, entry);
        onClose();
    };

    /** `topic_container` is the reason list showing topics. */
    const shown = (container === 'topic_container') ? 'reason_container' : container;

    const userItems: TemplateItem[] = listedUsers.map(user => ({
        key: String(user.userId),
        from: 'user_prototype',
        bindings: {
            '': { onPointerTap: () => selectUser(user) },
            user_bg: { alpha: (user.userId === reportedUserId) ? 1 : 0 },
            user_name: { caption: user.userName },
            room_name: { caption: user.roomName ? t('help.emergency.main.step.two.room.name', '', { room_name: user.roomName }) : '' },
            user_avatar: { children: (
                <AvatarImageWidgetHead
                    figure={user.figure}
                    cropped={false}
                />
            ) },
        },
    }));

    const chatLineItems: TemplateItem[] = (entry === 'im')
        ? imLines.map(item => ({
                key: `im_${item.index}`,
                from: 'chat_prototype',
                bindings: {
                    chat_text: { caption: item.text, onPointerTap: () => toggleHelpImLine(item.index) },
                    chat_check: { selected: item.selected, onPointerTap: () => toggleHelpImLine(item.index) },
                },
            }))
        : chatLines.map(item => ({
                key: String(item.index),
                from: 'chat_prototype',
                bindings: {
                    chat_text: { caption: item.text, onPointerTap: () => toggleHelpChatLine(item.index) },
                    chat_check: { selected: item.selected, onPointerTap: () => toggleHelpChatLine(item.index) },
                },
                arrange: fitListText('chat_text', 0),
            }));

    const topics = (container === 'topic_container') ? (categories.find(category => category.name === categoryName)?.topics ?? []) : [];
    /** The room report's one button, which opens the room topic. */
    const roomReportItems: TemplateItem[] = [ {
        key: ROOM_REPORT_TOPIC_NAME,
        from: 'reason_prototype',
        bindings: {
            '': {
                onPointerTap: () => {
                    // The topic of that name the server listed, if any.
                    setTopic(categories.flatMap(category => category.topics).find(topicData => topicData.name === ROOM_REPORT_TOPIC_NAME));
                    setContainer('message_container');
                },
            },
            name: { caption: t(`help.cfh.topic.${ROOM_REPORT_TOPIC_ID}`, '', { name: reportedUserName }) },
        },
        arrange: fitListText('name', 5),
    } ];
    const reasonItems: TemplateItem[] = roomReportButton
        ? roomReportItems
        : (container === 'topic_container')
                ? topics.map(entry => ({
                        key: `topic_${entry.id}`,
                        from: 'reason_prototype',
                        bindings: {
                            '': { onPointerTap: () => pickTopic(entry) },
                            name: { caption: t(`help.cfh.topic.${entry.id}`, '', { name: reportedUserName }) },
                        },
                        arrange: fitListText('name', 5),
                    }))
                : categories.map(category => ({
                        key: `reason_${category.name}`,
                        from: 'reason_prototype',
                        bindings: {
                            '': { onPointerTap: () => showTopics(category.name) },
                            name: { caption: `\${help.cfh.reason.${category.name}}` },
                        },
                    }));

    /** A forum thread's or message's report shows no user at all. */
    const forumReport = (entry === 'thread') || (entry === 'message');

    const bindings: TemplateBindings = {
        ...Object.fromEntries(CONTAINERS.map(name => [ name, { visible: false } ])),
        [shown]: { visible: true },
        continue_button: { visible: REQUIRES_CONTINUE_BUTTON.includes(shown), onPointerTap: onContinue },
        user: { visible: REQUIRES_USER_DATA.includes(shown) },
        back_button: { visible: (container !== 'start_container') && ((entry === 'im') ? (container !== 'chat_container') : ((entry === 'room') || (entry === 'photo') || (entry === 'thread') || (entry === 'message')) ? (container !== 'reason_container') : true), onPointerTap: onBack },

        reports_status_bitmap: { visible: reportsStatusEnabled },
        reports_status: {
            visible: reportsStatusEnabled,
            onPointerTap: () => {
                requestCfhReportsStatus(send);
                onClose();
            },
        },
        button_account: {
            onPointerTap: () => {
                openHabboMainPage(zendeskUrl ?? '');
                onClose();
            },
        },
        faq_link: { onPointerTap: () => { openHabboMainPage(faqUrl ?? ''); } },
        sanction_info_link: {
            onPointerTap: () => {
                requestSanctionStatus(send);
                onClose();
            },
        },
        button_user_report: { onPointerTap: showUsers },

        user_list: { items: userItems },

        // A room report shows the room's name alone.
        user_info_title: { visible: (entry !== 'room') && !forumReport },
        reported_user_avatar: { visible: (entry !== 'room') && !forumReport && !!reportedUser, children: reportedUser && (
            <AvatarImageWidgetHead
                figure={reportedUser.figure}
                cropped
            />
        ) },
        reported_user_name: { visible: !forumReport, caption: (entry === 'room') ? reportedRoomName : reportedUserName },
        // Only the avatar menu's report offers another user.
        change_user: { visible: (entry === undefined) || (entry === 'user'), onPointerTap: showUsers },

        chat_list: { items: chatLineItems },

        reason_list: { items: reasonItems },

        // The unlawful fields stay hidden, and the description is the default one.
        unlawful_message_content: { visible: false },
        message_container_description: { caption: '${help.emergency.main.step.one.description}' },
        help_message: {
            children: (
                <HelpMessageInput
                    value={message}
                    onChange={setMessage}
                    maxChars={FIELD_MAX_CHARS}
                    emptyMessage={t('help.emergency.main.step.one.entry.instruction')}
                    width={390}
                    height={HELP_MESSAGE_HEIGHT}
                />
            ),
        },

        submit_button: { onPointerTap: onSubmit },
    };

    const arrange = ({ find }: TemplateWindows) => {
        find('help_message')?.setHeight(HELP_MESSAGE_HEIGHT);
    };

    return (
        <ModalDialog>
            <TemplateWindow
                id={TEMPLATE}
                frame={frame}
                bindings={bindings}
                arrange={arrange}
            />
        </ModalDialog>
    );
};
