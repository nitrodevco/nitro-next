/**
 * The friend bar (`HabboFriendBarView`, `new_bar` template) at the right end of the bottom bar: the
 * friend tools, the tabs with page arrows and the collapse button.
 *
 * The tabs are the online friends that fit right of the toolbar, then find friends tabs. One tab is
 * selected at a time; paging, a press on the bar itself or a press anywhere else deselect it. The
 * collapsed state is saved as bit 1 of the account's `uiFlags`, and the chat bar is told only the
 * visible width. Friend requests are counted only with `friendbar.requests.enabled` on.
 *
 * Not ported: the dimmer over the bar while the room entry effect runs, and the `friendbar/` link
 * tracker.
 */
import { FriendRequestStateType } from '@nitrodevco/nitro-packets';
import { Container as PixiContainer, FederatedPointerEvent } from 'pixi.js';
import { forwardRef, useCallback, useRef, useState } from 'react';

import { findNewFriends, followFriendFromBar, openProfile, saveFriendBarExpanded, startFriendBarConversation, trackEventLog } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigBoolean, useIsWindowVisible, useToolbarAreaWidth, useTranslation, useWindowActions } from '#base/context/system';
import { FriendBarNotification, useFriendBarCollapsed, useFriendBarFriends, useFriendRequests, useUserMessengerActions, useUserStore } from '#base/context/user';
import { easeOutCubic, useTween, useViewportSize } from '#base/hooks';
import { Region, TemplateBindings, TemplateItem, TemplateWindow, TemplateWindows, useOutsideClick, useTemplate } from '#base/theme';
import { getBadgeName } from '#base/utils';
import { UnseenItemCounterView } from '#base/views/shared/UnseenItemCounterView';

import { FRIEND_BAR_BOTTOM_OFFSET, FRIEND_BAR_COLLAPSE_MS, FRIEND_BAR_HEIGHT, FRIEND_BAR_TOOLS_WIDTH, friendBarWidth, layoutFriendBar, maxFriendBarTabs, pageFriendBar } from './friendBarLayout';
import {
    CONTROLS_PIECE_TEMPLATE,
    FIND_FRIENDS_TAB_TEMPLATE,
    findFriendsTabItem,
    FRIEND_TAB_TEMPLATE,
    friendTabItem,
    friendTokens,
    growSelectedFindFriendsTab,
    growSelectedFriendTab,
    listItemAt,
    MESSAGE_PIECE_TEMPLATE,
    TokenTexts,
} from './friendBarTabs';
import { GAME_TOKEN_TYPE } from './FriendBarTokenIcon';
import { useFriendBarMessengerIcon } from './useFriendBarMessengerIcon';

const BAR_TEMPLATE = 'habbo-friend-bar-com/new_bar_xml';

/** One shared array for every friend without notifications. */
const NO_NOTIFICATIONS: FriendBarNotification[] = [];

/** The selected tab: a friend by id, or a find friends tab by its place among them. */
type SelectedTab = { friendId: number } | { findIndex: number } | null;

/** A tab by its place in `list`: a friend by id, or a find friends tab by its place among them. */
type TabKey = { friendId: number } | { findIndex: number };

const sameTab = (a: SelectedTab, b: TabKey) => !!a && (('friendId' in a) ? (('friendId' in b) && (a.friendId === b.friendId)) : (('findIndex' in b) && (a.findIndex === b.findIndex)));

export const FriendBarView = forwardRef<PixiContainer>((_, ref) => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const { showWindow, hideWindow, toggleWindow } = useWindowActions();
    const friends = useFriendBarFriends();
    const requests = useFriendRequests();
    const notificationsByFriend = useUserStore(x => x.friendBarNotifications);
    const requestsEnabled = useConfigBoolean('friendbar.requests.enabled');
    const friendListOpen = useIsWindowVisible('friendlist');
    const collapsed = useFriendBarCollapsed();
    const toolbarAreaWidth = useToolbarAreaWidth();
    const { width: viewportWidth } = useViewportSize();
    const friendTemplate = useTemplate(FRIEND_TAB_TEMPLATE);
    const messageTemplate = useTemplate(MESSAGE_PIECE_TEMPLATE);
    const controlsTemplate = useTemplate(CONTROLS_PIECE_TEMPLATE);
    const findFriendsTemplate = useTemplate(FIND_FRIENDS_TAB_TEMPLATE);
    const messengerIcon = useFriendBarMessengerIcon();
    const [ startIndex, setStartIndex ] = useState(0);
    const [ selected, setSelectedTab ] = useState<SelectedTab>(null);
    const [ exposed, setExposed ] = useState<TabKey | null>(null);
    const { clearViewedFriendBarNotifications } = useUserMessengerActions();
    const barRef = useRef<PixiContainer | null>(null);

    // The toolbar measures the bar through the forwarded ref, and the press-outside check needs it
    // too.
    const attachBar = useCallback((node: PixiContainer | null) => {
        barRef.current = node;

        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
    }, [ ref ]);

    /** A friend's tab that closes drops its shown-once tokens. */
    const setSelected = (next: SelectedTab) => {
        const closing = (selected && ('friendId' in selected)) ? selected.friendId : undefined;

        if ((closing !== undefined) && !(next && ('friendId' in next) && (next.friendId === closing))) clearViewedFriendBarNotifications(closing);

        // Selecting a tab conceals it.
        if (next) setExposed(null);

        setSelectedTab(next);
    };

    // A press anywhere off the bar (and its open tab) deselects.
    useOutsideClick(barRef, () => setSelected(null), selected !== null);

    // 0 open, 1 collapsed, and in between while it slides.
    const collapseProgress = useTween(collapsed ? 1 : 0, FRIEND_BAR_COLLAPSE_MS, easeOutCubic);

    // An accepted or declined request no longer counts.
    const numRequests = requestsEnabled ? Object.values(requests).filter(request => request.state === FriendRequestStateType.Open).length : 0;
    // The tabs get the desktop right of the toolbar.
    const maxTabs = maxFriendBarTabs(viewportWidth - toolbarAreaWidth);
    const bar = layoutFriendBar(friends.length, maxTabs, startIndex);
    const shownFriends = friends.slice(bar.startIndex, bar.startIndex + bar.friendTabs);
    const tabs = bar.friendTabs + bar.findFriendsTabs;
    const fullWidth = friendBarWidth(tabs, bar.arrows, collapsed);
    // The width of the part of the bar on screen.
    const visibleWidth = Math.round(fullWidth + ((FRIEND_BAR_TOOLS_WIDTH - fullWidth) * collapseProgress));

    const page = (direction: -1 | 1) => {
        const next = pageFriendBar(bar.startIndex, direction, friends.length, numRequests, maxTabs);

        if (next === bar.startIndex) return;

        setSelected(null);
        setStartIndex(next);
    };

    /** Saves the other state to the account and drops the selection. */
    const toggleCollapsed = () => {
        setSelected(null);
        saveFriendBarExpanded(send, collapsed);
    };

    const toggleFriendList = () => {
        if (friendListOpen) hideWindow('friendlist');
        else showWindow('friendlist', { tab: (numRequests > 0) ? 'requests' : 'friends' });

        trackEventLog(send, 'Toolbar', 'FRIENDLIST', friendListOpen ? 'close' : 'open');
    };

    /** A token's `message_piece` texts. */
    const tokenTexts = (token: FriendBarNotification): TokenTexts => {
        switch (token.typeCode) {
            case 0: return { title: t('friendbar.notify.event'), message: token.message };
            case 1: return { title: t('friendbar.notify.achievement'), message: getBadgeName(t, token.message) };
            case 2: return { title: t('friendbar.notify.quest'), message: t(`quests.${token.message}.name`) };
            case GAME_TOKEN_TYPE: return { title: t('friendbar.notify.game'), message: t(`gamecenter.${token.message}.name`) };
            default: return { title: '', message: '' };
        }
    };

    /** The handlers a tab at `key` gets. */
    const handlersFor = (key: TabKey) => ({
        onToggle: () => setSelected(sameTab(selected, key) ? null : key),
        // A selected tab is not exposed.
        onExpose: (on: boolean) => {
            if (sameTab(selected, key)) return;

            setExposed(current => (on ? key : ((current && sameTab(current, key)) ? null : current)));
        },
        onDeselect: () => setSelected(null),
    });

    const items: TemplateItem[] = [];

    if (friendTemplate) {
        for (const friend of shownFriends) {
            const key = { friendId: friend.playerId };

            items.push(friendTabItem(friendTemplate, {
                ...handlersFor(key),
                friend,
                tokens: friendTokens(notificationsByFriend[friend.playerId] ?? NO_NOTIFICATIONS),
                selected: sameTab(selected, key),
                exposed: sameTab(exposed, key),
                profileTooltip: t('infostand.profile.link.tooltip', ''),
                tokenTexts,
                messageTemplate,
                controlsTemplate,
                onChat: () => startFriendBarConversation(send, friend.playerId),
                onVisit: () => followFriendFromBar(send, friend.playerId),
                onProfile: () => openProfile(send, friend.playerId),
            }));
        }
    }

    if (findFriendsTemplate) {
        for (let findIndex = 0; findIndex < bar.findFriendsTabs; findIndex++) {
            const key = { findIndex };

            items.push(findFriendsTabItem(findFriendsTemplate, {
                ...handlersFor(key),
                index: findIndex,
                selected: sameTab(selected, key),
                exposed: sameTab(exposed, key),
                onFind: () => findNewFriends(send),
            }));
        }
    }

    let selectedIndex = -1;

    if (selected) selectedIndex = ('friendId' in selected) ? shownFriends.findIndex(friend => friend.playerId === selected.friendId) : (shownFriends.length + selected.findIndex);

    const bindings: TemplateBindings = {
        // A press on the bar itself deselects.
        '': {
            onPointerDown: (event: FederatedPointerEvent) => {
                if (event.target === event.currentTarget) setSelected(null);
            },
        },
        line: { visible: !collapsed },
        icon_all_friends: {
            onPointerTap: toggleFriendList,
            // The counter's right edge is 5 in from the region's, at its top.
            children: (
                <UnseenItemCounterView
                    count={numRequests}
                    layout={{ position: 'absolute', right: 5, top: 0 }}
                />
            ),
        },
        // Opens the friend list on its search tab, or closes it if that is where it is.
        icon_find_friends: { onPointerTap: () => toggleWindow('friendlist', { tab: 'search' }) },
        ...messengerIcon,
        collapse_left: { visible: collapsed, onPointerTap: toggleCollapsed },
        collapse_right: { visible: !collapsed, onPointerTap: toggleCollapsed },
        button_left_page: { visible: bar.arrows, disabled: !bar.canPageLeft, alpha: bar.canPageLeft ? 1 : 0.2, onPointerDown: bar.canPageLeft ? () => page(-1) : undefined },
        button_right_page: { visible: bar.arrows, disabled: !bar.canPageRight, alpha: bar.canPageRight ? 1 : 0.2, onPointerDown: bar.canPageRight ? () => page(1) : undefined },
        list: { items },
    };

    const arrange = ({ root, find }: TemplateWindows) => {
        const window = root();

        if (!window) return;

        if (!collapsed) find('line')?.setX(1);

        // The selected tab grows upwards over the bar.
        const tab = (selectedIndex >= 0) ? listItemAt(find('list'), selectedIndex) : undefined;

        if (tab && selected) {
            if ('friendId' in selected) growSelectedFriendTab(tab);
            else if (findFriendsTemplate) growSelectedFindFriendsTab(tab, findFriendsTemplate);
        }

        let x = 0;

        for (const child of window.children) {
            if (!child.visible) continue;

            child.setX(x);
            x += child.width;
        }

        window.setWidth(x);
    };

    return (
        <Region
            ref={attachBar}
            layout={{ position: 'absolute', right: 0, bottom: FRIEND_BAR_BOTTOM_OFFSET, width: visibleWidth, height: FRIEND_BAR_HEIGHT }}
        >
            <TemplateWindow
                id={BAR_TEMPLATE}
                width={fullWidth}
                bindings={bindings}
                arrange={arrange}
            />
        </Region>
    );
});

FriendBarView.displayName = 'FriendBarView';
