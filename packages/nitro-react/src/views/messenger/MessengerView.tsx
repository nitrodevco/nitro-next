/**
 * The messenger window (`MainView`, `messenger` template): the tabs of the open conversations, the
 * selected conversation with its buttons, and the input.
 *
 * - The conversation is kept scrolled to the newest, and asks for older history when scrolled to the
 *   top.
 * - The habbicon picker opens above the input; a pick is seen and sent, and shift keeps the picker
 *   up. Closing it by the button, a press outside or the messenger hiding (once a picker was made)
 *   resets the unseen habbicons; a pick and the hub button do not.
 * - A resize re-lays the items and refills the tabs.
 *
 * The separator's label is hidden while no conversation is selected, where Flash shows it; the
 * window is hidden then, so it is not seen either way.
 */
import { useEffect, useRef, useState } from 'react';

import {
    followMessengerConversation,
    getMessengerFriend,
    hideMessenger,
    hideMessengerConversation,
    openHabbiconHub,
    openMessengerConversationProfile,
    removeUnseenHabbicon,
    requestMessengerHistory,
    resetUnseenHabbicons,
    selectMessengerConversation,
    sendMessengerHabbicon,
    sendMessengerMessage,
} from '#base/commands';
import { reportUserFromIM } from '#base/commands/help/helpCommands';
import { AvatarImage } from '#base/components/AvatarImage';
import { useWebSocketContext } from '#base/context/communication';
import { useHabbiconsStore } from '#base/context/habbicons';
import {
    groupMessengerEntries,
    MESSENGER_ENTRY_INFO,
    MESSENGER_ENTRY_INVITATION,
    MESSENGER_ENTRY_NOTIFICATION,
    MESSENGER_ENTRY_OTHER,
    MESSENGER_ENTRY_OWN,
    MESSENGER_ITEM_WIDTH_INSET,
    MESSENGER_NO_CONVERSATION,
    MESSENGER_NOTIFICATION_ICON_WIDTH,
    MessengerChatEntry,
    MessengerConversation,
    useMessengerActions,
    useMessengerStore,
} from '#base/context/messenger';
import { useConfigBoolean, useGroupBadgeImageUrl } from '#base/context/system';
import { useFriends, useOwnUserFigure, useOwnUserGender, useUserStore } from '#base/context/user';
import { useReopenGuard } from '#base/hooks';
import { Box, findTemplateChild, getGlobalRect, Template, TemplateElement, TemplateItem, TemplateWindow, TemplateWindows, useTemplate, useTemplateFrame } from '#base/theme';
import { HabbiconPickerLook, HabbiconPickerView } from '#base/views/habbicons/HabbiconPickerView';

import { MESSENGER_CHAT_BUBBLE_TEMPLATE, messengerCaption, messengerChatBubbleItem } from './MessengerChatBubble';
import { MessengerInput } from './MessengerInput';

const TEMPLATE = 'habbo-messenger-com/messenger_xml';
/** The picker's sizes and slot colours. */
const HABBICON_PICKER_LOOK: HabbiconPickerLook = {
    template: 'habbo-messenger-com/messenger_habbicon_picker_xml',
    width: 256,
    minHeight: 94,
    maxHeight: 304,
    topBarHeight: 42,
    bottomPadding: 6,
    columns: 5,
    slotSize: 45,
    slotSpacing: 2,
    filledColor: 0xffffff,
    emptyColor: 0xdddddd,
    hoverColor: 0xeeeeee,
    filledBlend: 0.85,
    emptyBlend: 0.4,
    seededPlaceholder: false,
};
/** The picker's bottom sits this far above `input_widget`, which shares the button's y. */
const HABBICON_PICKER_GAP = 4;
/** The frame's layout width. */
const FRAME_WIDTH = 282;
/**
 * `avatar_list`'s layout width and a tab's, which tabs are fitted into; the list stretches with the
 * frame.
 */
const AVATAR_LIST_WIDTH = 248;
const AVATAR_SIZE = 35;
/** `input_widget`'s layout width; it stretches with the frame. */
const INPUT_WIDTH = 232;
const INPUT_MAX_CHARS = 120;
/** `avatar_image`: the 45x72 widget the small head is drawn in the middle of. */
const AVATAR_IMAGE_WIDTH = 45;
const AVATAR_IMAGE_HEIGHT = 72;

const INPUT_EMPTY_MESSAGE = '${messenger.window.input.default}';

/**
 * `avatar_list`'s tab at its selected and unselected blend, as two copies so that the two never
 * share an element. The blend fades only the tab's own border, not its children.
 */
const tabPrototypes = new WeakMap<Template, { selected: TemplateElement; unselected: TemplateElement }>();

const tabPrototype = (template: Template, selected: boolean): TemplateElement | undefined => {
    let made = tabPrototypes.get(template);

    if (!made) {
        const tab = findTemplateChild(template.elements, 'avatar_list')?.children[0];

        if (!tab) return undefined;

        made = { selected: { ...structuredClone(tab), blend: 1 }, unselected: { ...structuredClone(tab), blend: 0 } };
        tabPrototypes.set(template, made);
    }

    return selected ? made.selected : made.unselected;
};

/** A notice's text is the item's width less its 55px icon. */
const arrangeNotice = (itemWidth: number) => ({ find }: TemplateWindows) => {
    find('content')?.setWidth(itemWidth - MESSENGER_NOTIFICATION_ICON_WIDTH);
};

/** Holds `msg_info`'s text to the item width. */
const arrangeInfo = (itemWidth: number) => ({ find }: TemplateWindows) => {
    const content = find('content');

    if (!content) return;

    content.minWidth = itemWidth;
    content.maxWidth = itemWidth;
    content.setWidth(itemWidth);
};

export const MessengerView = () => {
    const { send } = useWebSocketContext();
    const template = useTemplate(TEMPLATE);
    const bubbleTemplate = useTemplate(MESSENGER_CHAT_BUBBLE_TEMPLATE);
    const conversations = useMessengerStore(x => x.conversations);
    const entries = useMessengerStore(x => x.entries);
    const selectedChatId = useMessengerStore(x => x.selectedChatId);
    const avatarScrollOffset = useMessengerStore(x => x.avatarScrollOffset);
    const { setAvatarScrollOffset } = useMessengerActions();
    const habbiconPreviews = useHabbiconsStore(x => x.previews);
    const habbiconDirections = useHabbiconsStore(x => x.directions);
    const friends = useFriends();
    const ownFigure = useOwnUserFigure();
    const ownGender = useOwnUserGender();
    const ownName = useUserStore(x => x.name);
    const groupBadgeUrl = useGroupBadgeImageUrl();
    const [ frameSize, setFrameSize ] = useState<{ width: number; height: number } | null>(null);
    const frame = useTemplateFrame({ id: 'messenger', defaultPosition: { x: 120, y: 120 }, resizeDirection: 'all', onResize: setFrameSize, onClose: hideMessenger, closeButtonVariant: '102' });
    const habbiconsEnabled = useConfigBoolean('habbicons.enabled');
    const [ pickerAt, setPickerAt ] = useState<{ x: number; bottom: number } | null>(null);
    // Flash makes the picker once, so its search lasts between openings.
    const [ pickerQuery, setPickerQuery ] = useState('');
    // Whether a picker was made; hiding the messenger then resets the unseen habbicons.
    const pickerMade = useRef(false);
    // A press on the button that just closed the picker from outside must not open it again.
    const pickerGuard = useReopenGuard();
    /** `resetUnseen` is false only for a pick and the hub button. */
    const closePicker = (resetUnseen: boolean) => {
        pickerGuard.markClosed();
        setPickerAt(null);

        if (resetUnseen) resetUnseenHabbicons();
    };

    useEffect(() => () => {
        if (pickerMade.current) resetUnseenHabbicons();
    }, []);

    const frameWidth = frameSize?.width ?? FRAME_WIDTH;
    // The frame's width change, which `avatar_list` and `input_widget` stretch by too.
    const widthChange = frameWidth - FRAME_WIDTH;
    const itemWidth = frameWidth - MESSENGER_ITEM_WIDTH_INSET;

    const visible = conversations.filter(conversation => conversation.visible);
    const selected = conversations.find(conversation => conversation.chatId === selectedChatId);
    const friendName = selected?.name ?? '';
    // Skips the scrolled-past tabs, then takes as many as fit.
    const shownTabs = visible.slice(avatarScrollOffset, avatarScrollOffset + Math.floor((AVATAR_LIST_WIDTH + widthChange) / AVATAR_SIZE));
    const moreRight = visible.length > (avatarScrollOffset + shownTabs.length);
    const selectedEntries = entries[selectedChatId] ?? [];
    const selectedFriend = (selectedChatId > 0) ? friends[selectedChatId] : undefined;
    const newest = selectedEntries[selectedEntries.length - 1];

    const tabItem = (conversation: MessengerConversation, index: number): TemplateItem[] => {
        const prototype = template && tabPrototype(template, conversation.chatId === selectedChatId);
        const friend = conversation.chatId > 0;

        if (!prototype) return [];

        return [ {
            key: String(conversation.chatId),
            from: prototype,
            bindings: {
                avatar_image: {
                    visible: friend,
                    children: friend && (
                        <Box layout={{ width: AVATAR_IMAGE_WIDTH, height: AVATAR_IMAGE_HEIGHT, alignItems: 'center', justifyContent: 'center' }}>
                            <AvatarImage
                                figure={conversation.figure}
                                gender={conversation.gender}
                                headOnly
                                direction={2}
                                scale={0.5}
                            />
                        </Box>
                    ),
                },
                group_badge_image: { visible: !friend, asset: friend ? undefined : groupBadgeUrl(conversation.figure) },
                chat_indicator: { visible: conversation.unread },
                avatar_click_region: { tooltip: conversation.name, onPointerTap: () => selectMessengerConversation(send, conversation.chatId) },
            },
            arrange: ({ root }: TemplateWindows) => {
                root()?.setX(index * AVATAR_SIZE);
            },
        } ];
    };

    const chatItem = (group: MessengerChatEntry[], key: string): TemplateItem[] => {
        const first = group[0];
        const bubble = (args: Omit<Parameters<typeof messengerChatBubbleItem>[1], 'key' | 'entries' | 'width' | 'habbiconPreviews' | 'habbiconDirections' | 'onProfile'>) => (bubbleTemplate
            ? [ messengerChatBubbleItem(bubbleTemplate, { ...args, key, entries: group, width: itemWidth, habbiconPreviews, habbiconDirections, onProfile: userId => openMessengerConversationProfile(send, userId) }) ]
            : []);

        switch (first.type) {
            case MESSENGER_ENTRY_OWN:
                return bubble({
                    flipped: false,
                    figure: ownFigure,
                    gender: ownGender,
                    userName: ownName,
                    userId: 0,
                    persistedForOffline: !!selectedFriend && !selectedFriend.isOnline && (selectedFriend.persistedUser || selectedFriend.pocketHabboUser),
                });
            case MESSENGER_ENTRY_OTHER:
                return bubble({
                    flipped: true,
                    figure: first.senderFigure,
                    gender: getMessengerFriend(first.senderId)?.gender ?? ownGender,
                    userName: first.senderName,
                    userId: first.senderId,
                    persistedForOffline: false,
                });
            case MESSENGER_ENTRY_NOTIFICATION:
            case MESSENGER_ENTRY_INVITATION:
                return [ {
                    key,
                    from: (first.type === MESSENGER_ENTRY_NOTIFICATION) ? 'msg_notification' : 'msg_invitation',
                    bindings: { content: { caption: messengerCaption(first.message.text, first.message.localized) } },
                    arrange: arrangeNotice(itemWidth),
                } ];
            case MESSENGER_ENTRY_INFO:
                return [ {
                    key,
                    from: 'msg_info',
                    bindings: { content: { caption: messengerCaption(first.message.text, first.message.localized) } },
                    arrange: arrangeInfo(itemWidth),
                } ];
            default:
                return [];
        }
    };

    return (
        <>
            <TemplateWindow
                id={TEMPLATE}
                part="frame"
                frame={frame}
                parameters={{
                    'messenger.window.title': { open_chat_count: String(visible.length) },
                    'messenger.window.separator': { friend_name: friendName },
                    'messenger.window.input.default': { friend_name: friendName },
                }}
                bindings={{
                    avatar_list: { items: shownTabs.flatMap(tabItem) },
                    avatars_scroll_left: { visible: avatarScrollOffset > 0, onPointerTap: () => setAvatarScrollOffset(avatarScrollOffset - 1) },
                    avatars_scroll_right: { visible: moreRight, onPointerTap: () => setAvatarScrollOffset(avatarScrollOffset + 1) },
                    separator_label: { visible: ((selectedChatId < 0) || !!selected) && (selectedChatId !== MESSENGER_NO_CONVERSATION) },
                    follow_button: { onPointerTap: () => followMessengerConversation(send, selectedChatId) },
                    profile_button: { onPointerTap: () => openMessengerConversationProfile(send, selectedChatId) },
                    report_button: { onPointerTap: () => reportUserFromIM(selectedChatId) },
                    close_conversation_button: { onPointerTap: () => hideMessengerConversation(send, selectedChatId) },
                    habbicon_button: {
                        onPointerTap: (event) => {
                            if (!habbiconsEnabled || pickerGuard.justClosed()) return;

                            if (pickerAt) {
                                closePicker(true);

                                return;
                            }

                            const button = getGlobalRect(event.currentTarget);

                            pickerMade.current = true;

                            setPickerAt({ x: Math.round(button.x), bottom: Math.round(button.y) - HABBICON_PICKER_GAP });
                        },
                    },
                    conversation: {
                        items: groupMessengerEntries(selectedChatId, selectedEntries).flatMap(item => chatItem(item.entries, item.key)),
                        // Includes the bubbles' template: until it is in, the list holds only the
                        // notices.
                        scrollEndKey: `${selectedChatId}:${selectedEntries.length}:${newest?.messageId ?? ''}:${bubbleTemplate ? 1 : 0}`,
                        onReachStart: () => requestMessengerHistory(send, selectedChatId),
                    },
                    input_widget: {
                        children: (
                            <MessengerInput
                                width={INPUT_WIDTH + widthChange}
                                emptyMessage={INPUT_EMPTY_MESSAGE}
                                parameters={{ 'messenger.window.input.default': { friend_name: friendName } }}
                                maxChars={INPUT_MAX_CHARS}
                                onSubmit={message => sendMessengerMessage(send, message)}
                            />
                        ),
                    },
                }}
            />
            {habbiconsEnabled && pickerAt && (
                <HabbiconPickerView
                    look={HABBICON_PICKER_LOOK}
                    x={pickerAt.x}
                    bottom={pickerAt.bottom}
                    query={pickerQuery}
                    onQueryChange={setPickerQuery}
                    // The habbicon is seen, then sent; shift keeps the picker up.
                    onPick={(habbiconId, keepOpen) => {
                        removeUnseenHabbicon(habbiconId);
                        sendMessengerHabbicon(send, habbiconId);

                        if (!keepOpen) closePicker(false);
                    }}
                    onOpenHub={() => {
                        openHabbiconHub();
                        closePicker(false);
                    }}
                    onClose={() => closePicker(true)}
                />
            )}
        </>
    );
};
