/**
 * The navigator's actions over `navigatorStore` (`HabboNewNavigator`): entering a room or room
 * network, searching, window preferences, the in-room dialogs it owns, and creating a room.
 */
import { RoomTradeModeEnum } from '@nitrodevco/nitro-api';
import {
    AddFavouriteRoomComposer,
    ConvertGlobalRoomIdComposer,
    CreateFlatComposer,
    CreateFlatComposerType,
    DeleteFavouriteRoomComposer,
    EditEventComposer,
    GetCustomRoomFilterComposer,
    GetGuestRoomComposer,
    GetHabboGroupDetailsComposer,
    NavigatorAddCollapsedCategoryComposer,
    NavigatorAddSavedSearchComposer,
    NavigatorDeleteSavedSearchComposer,
    NavigatorRemoveCollapsedCategoryComposer,
    NavigatorSetSearchCodeViewModeComposer,
    NewNavigatorSearchComposer,
    OpenFlatConnectionComposer,
    QuitComposer,
    RoomNetworkOpenConnectionComposer,
    SetNewNavigatorWindowPreferencesComposer,
    UpdateHomeRoomComposer,
    UpdateRoomCategoryAndTradeSettingsComposer,
    UpdateRoomFilterComposer,
} from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { groupStore } from '#base/context/groups';
import { navigatorStore } from '#base/context/navigator';
import { systemStore } from '#base/context/system';
import { GetDesktopSize, moveFrame } from '#base/theme';

import { trackEventLog } from '../system/trackingCommands';

/** The prefixes a tag and an owner search carry, as the navigator's own filter menu sends them. */
const TAG_FILTER_PREFIX = 'tag:';
const OWNER_FILTER_PREFIX = 'owner:';

/** The All Rooms tab, where every search made from outside the window is sent. */
const HOTEL_VIEW_SEARCH_CODE = 'hotel_view';
/** The navigator's My World tab. */
const MY_WORLD_SEARCH_CODE = 'myworld_view';

const trackNavigator = (send: Send, action: string, type: string, extraString: string = '', extraInt: number = 0) => trackEventLog(send, 'NewNavigator', type, action, extraString, extraInt);

const searchLogString = (searchCode: string, filteringData: string) => searchCode + (filteringData && `:${filteringData}`);

/** Logs the room with the name the current results give it. */
const trackGoToRoom = (send: Send, roomId: number, source: string = 'mainview') => {
    const room = navigatorStore.getState().searchResult?.blocks.flatMap(block => block.guestRooms).find(x => x.roomId === roomId);

    trackNavigator(send, 'go', source, room?.name ?? '', roomId);
};

/**
 * Sends `OpenFlatConnection` (unless `skipOpenConnection`, for when the server is opening the
 * connection itself) and starts the room session right away. That start is what makes the room
 * engine create the room and the UI leave the hotel view, before any reply from the server.
 */
export const goToRoom = (send: Send, roomId: number, password: string = '', skipOpenConnection: boolean = false) => {
    if (!skipOpenConnection) send(new OpenFlatConnectionComposer({ roomId, password, unknown1: -1 }));

    systemStore.getState().startRoomSession(roomId);
};

/** The id a room network session starts with, before the server names the room. */
const ROOM_NETWORK_SESSION_ROOM_ID = 1;

/**
 * Closes the room info panel and starts a room session; the server then picks the network's room.
 * The home room is sent only when asked for and set, else 0.
 */
export const goToRoomNetwork = (send: Send, networkId: number, goToHomeRoom: boolean) => {
    const { homeRoomId, hideWindow, startRoomSession } = systemStore.getState();

    hideWindow('room_info');
    send(new RoomNetworkOpenConnectionComposer({ networkId, homeRoomId: (goToHomeRoom && (homeRoomId > 0)) ? homeRoomId : 0 }));
    startRoomSession(ROOM_NETWORK_SESSION_ROOM_ID);
};

/**
 * A room forward asks for the room info with `roomForward` set and closes the navigator window. The
 * `GetGuestRoomResult` handler then starts the session, or shows the doorbell or password popup
 * first for a locked room.
 */
export const forwardToRoom = (send: Send, roomId: number, source?: string) => {
    send(new GetGuestRoomComposer({ roomId, enterRoom: false, roomForward: true }));

    systemStore.getState().hideWindow('navigator');

    trackGoToRoom(send, roomId, source);
};

/**
 * A room known only by its global id (the web API's room `uniqueId`) is converted by the server
 * first. Its `ConvertedRoomIdMessage` then forwards there, or opens the room's report when this was
 * a report.
 */
export const enterRoomWebRequest = (send: Send, globalId: string, webRoomReport = false, reportedName: string | null = null) => {
    navigatorStore.getState().setWebRoomReport(webRoomReport, reportedName);

    send(new ConvertGlobalRoomIdComposer({ flatId: globalId }));
};

/** The `navigator/report/<globalId>/<base64 name>` link. */
export const reportRoomFromWeb = (send: Send, globalId: string, reportedName: string) => enterRoomWebRequest(send, globalId, true, reportedName);

/** The same forward, but the navigator window is left as it is. */
export const goToPrivateRoom = (send: Send, roomId: number) => {
    send(new GetGuestRoomComposer({ roomId, enterRoom: false, roomForward: true }));
    trackGoToRoom(send, roomId);
};

/** The room an `ask_forward` link asked about, until its info is in; -1 for none. */
let askForwardRoomId = -1;

/**
 * The `navigator/ask_forward/<roomId>` link: asks for the room's plain info, which
 * `confirmAskForward` then offers to enter.
 */
export const askForwardToRoom = (send: Send, roomId: number) => {
    askForwardRoomId = roomId;
    send(new GetGuestRoomComposer({ roomId, enterRoom: false, roomForward: false }));
};

/**
 * Offers once to enter the room an `ask_forward` link asked about. Any other room's info leaves the
 * question open.
 */
export const confirmAskForward = (send: Send, roomId: number, roomName: string) => {
    if ((askForwardRoomId === -1) || (roomId !== askForwardRoomId)) return;

    askForwardRoomId = -1;

    const { interpolate, getLocalizationValue, showConfirm } = systemStore.getState();

    showConfirm(interpolate('${navigator.forward_confirmation.title}'), getLocalizationValue('navigator.forward_confirmation.desc', '', { room_name: roomName }), () => goToPrivateRoom(send, roomId));
};

/**
 * Entered through a room forward, so a locked or password protected home room still shows its popup.
 * Returns false when no home room is set.
 */
export const goToHomeRoom = (send: Send) => {
    const { homeRoomId } = systemStore.getState();

    if (homeRoomId < 1) return false;

    forwardToRoom(send, homeRoomId, 'external');

    return true;
};

/**
 * The same search answered in the last 4 s is shown again from the cache without asking; anything
 * else is sent, and kept as the search the refresh button repeats. Either way the navigator opens.
 * The window is not touched until the results land: `setSearchResult` then selects the tab they
 * answer and puts their filter back in the drop menu and the field, so a search made from anywhere
 * reads as though it was typed there.
 */
export const performNavigatorSearch = (send: Send, searchCode: string, filteringData: string = '') => {
    const { setIsSearching, getCachedSearchResult, receiveSearchResult, setLastSearch } = navigatorStore.getState();

    setIsSearching(true);

    const cached = getCachedSearchResult(searchCode, filteringData);

    if (cached) {
        receiveSearchResult(cached);
    } else {
        setLastSearch({ searchCode, filteringData });
        send(new NewNavigatorSearchComposer({ searchCodeOriginal: searchCode, filteringData }));
        trackNavigator(send, 'search', 'Search', searchLogString(searchCode, filteringData));
    }

    systemStore.getState().showWindow('navigator');
};

const WINDOW_PREFERENCES_INTERVAL_MS = 5000;

/**
 * Run every second once the window exists. Sends the window preferences when the window has moved,
 * changed height or shown or hidden its left pane, and the last send is more than 5 s old. The width
 * goes with them but is not compared; results mode is always 0.
 *
 * The first run takes the window as it was created: the preferences the server sent, or the window's
 * own place and size when there were none, with the left pane counted as hidden, as in Flash. A
 * window a theme placed is taken as it is once laid out, so the theme's place goes to the server
 * only when the player moves or resizes the window: a place they saved on another device stays
 * theirs.
 */
export const syncNavigatorWindowPreferences = (send: Send) => {
    const { windowGeometry, sentWindowPreferences, leftPaneHidden, preferences, windowPlacedByTheme, setSentWindowPreferences } = navigatorStore.getState();

    if (!windowGeometry) return;

    const now = Date.now();
    const leftPaneVisible = !leftPaneHidden;

    if (!sentWindowPreferences) {
        if (windowPlacedByTheme) {
            if (windowGeometry.height > 0) setSentWindowPreferences({ ...windowGeometry, leftPaneVisible, sentAt: now });

            return;
        }

        setSentWindowPreferences(preferences
            ? { x: preferences.windowX, y: preferences.windowY, width: preferences.windowWidth, height: preferences.windowHeight, leftPaneVisible, sentAt: now }
            : { ...windowGeometry, leftPaneVisible: false, sentAt: now });

        return;
    }

    const changed = (sentWindowPreferences.leftPaneVisible !== leftPaneVisible)
        || (sentWindowPreferences.x !== windowGeometry.x)
        || (sentWindowPreferences.y !== windowGeometry.y)
        || (sentWindowPreferences.height !== windowGeometry.height);

    if (!changed || ((now - sentWindowPreferences.sentAt) <= WINDOW_PREFERENCES_INTERVAL_MS)) return;

    setSentWindowPreferences({ ...windowGeometry, leftPaneVisible, sentAt: now });

    send(new SetNewNavigatorWindowPreferencesComposer({ ...windowGeometry, openSavedSearches: leftPaneVisible, resultsMode: 0 }));
    trackNavigator(send, 'windowsettings', 'Interface', `${windowGeometry.width} x ${windowGeometry.height}`);
};

/**
 * Run every second after the sync. A window over the desktop's left or top edge goes back to it,
 * then one over the right or bottom edge does, so one larger than the desktop hangs over the left
 * and the top.
 *
 * A window still where a theme placed it counts as sent at its new place, so the theme's place goes
 * on not being the player's (`syncNavigatorWindowPreferences`).
 */
export const keepNavigatorWindowInsideScreen = () => {
    const { windowGeometry, sentWindowPreferences, windowPlacedByTheme, setWindowGeometry, setSentWindowPreferences } = navigatorStore.getState();

    if (!windowGeometry?.width || !windowGeometry.height) return;

    const desktop = GetDesktopSize();
    const x = Math.min(desktop.width - windowGeometry.width, Math.max(0, windowGeometry.x));
    const y = Math.min(desktop.height - windowGeometry.height, Math.max(0, windowGeometry.y));

    if ((x === windowGeometry.x) && (y === windowGeometry.y)) return;

    if (windowPlacedByTheme && sentWindowPreferences && (sentWindowPreferences.x === windowGeometry.x) && (sentWindowPreferences.y === windowGeometry.y)) setSentWindowPreferences({ ...sentWindowPreferences, x, y });

    setWindowGeometry({ x, y });
    moveFrame('navigator', { dx: x, dy: y });
};

/** The running event's new name and description. */
export const editRoomEvent = (send: Send, adId: number, name: string, description: string) => send(new EditEventComposer({ id: adId, name, description }));

/** Gives the room the user is in the picked category and trade mode, and closes the dialog. */
export const enforceRoomCategory = (send: Send, roomId: number, categoryId: number, tradeType: RoomTradeModeEnum) => {
    send(new UpdateRoomCategoryAndTradeSettingsComposer({ roomId, categoryId, tradeType }));

    navigatorStore.getState().setEnforceCategorySelectionType(undefined);
};

/** Asks for the room's words and shows the window. */
export const openRoomFilter = (send: Send, flatId: number) => {
    navigatorStore.getState().setRoomFilterFlatId(flatId);

    send(new GetCustomRoomFilterComposer({ roomId: flatId }));

    systemStore.getState().showWindow('room_filter');
};

/**
 * Sends any word that is not empty and asks for the list again, since the server answers with the
 * words it kept.
 */
export const addRoomFilterWord = (send: Send, word: string) => {
    const { roomFilterFlatId } = navigatorStore.getState();

    if (!word.length) return;

    send(new UpdateRoomFilterComposer({ roomId: roomFilterFlatId, isAddingWord: true, word }));
    send(new GetCustomRoomFilterComposer({ roomId: roomFilterFlatId }));
};

/** The selected word leaves the list here and is sent; the list is not asked for again. */
export const removeRoomFilterWord = (send: Send) => {
    const { roomFilterFlatId, roomFilterWords, roomFilterSelectedIndex, removeRoomFilterWord: removeWord } = navigatorStore.getState();
    const word = roomFilterWords[roomFilterSelectedIndex];

    if (word === undefined) return;

    removeWord(word);

    send(new UpdateRoomFilterComposer({ roomId: roomFilterFlatId, isAddingWord: false, word }));
};

/** The window and its words go. */
export const closeRoomFilter = () => {
    navigatorStore.getState().clearRoomFilter();
    systemStore.getState().hideWindow('room_filter');
};

/** The refresh button: the last search sent, past the cache. */
export const refreshNavigatorSearch = (send: Send) => {
    const { lastSearch, removeCachedSearchResult } = navigatorStore.getState();

    if (!lastSearch) return;

    removeCachedSearchResult(lastSearch.searchCode, lastSearch.filteringData);
    performNavigatorSearch(send, lastSearch.searchCode, lastSearch.filteringData);
};

/**
 * The toolbar's navigator icon. When shown, the last search is sent again past the cache, so the
 * counts are current rather than from whenever the list was last fetched.
 */
export const toggleNavigator = (send: Send) => {
    const { visibleWindows, showWindow, hideWindow } = systemStore.getState();

    if (visibleWindows.navigator) {
        hideWindow('navigator');

        return;
    }

    showWindow('navigator');
    refreshNavigatorSearch(send);
};

/**
 * A block's `category_back`: the search before this one, which is not added to the history again
 * when it answers.
 */
export const goBackNavigatorSearch = (send: Send) => {
    const previous = navigatorStore.getState().stepBackSearchHistory();

    if (previous) performNavigatorSearch(send, previous.searchCode, previous.filteringData);

    trackNavigator(send, 'browse.back', 'Results');
};

/** A results block searched on its own, with the filter of the results it is in. */
export const showMoreOfNavigatorBlock = (send: Send, searchCode: string, filteringData: string) => {
    performNavigatorSearch(send, searchCode, filteringData);
    trackNavigator(send, 'browse.expandsearch', 'Results', searchLogString(searchCode, filteringData));
};

/** A saved search made again. */
export const performNavigatorSavedSearch = (send: Send, searchCode: string, filteringData: string) => {
    performNavigatorSearch(send, searchCode, filteringData);
    trackNavigator(send, 'savedsearch.execute', 'SavedSearch', searchLogString(searchCode, filteringData));
};

/** Logs the room info bubble opening, once for every show or move, and once more when it was closed. */
export const trackRoomInfoOpened = (send: Send, roomId: number, roomName: string, wasOpen: boolean) => {
    if (!wasOpen) trackNavigator(send, 'browse.openroominfo', 'Results', roomName, roomId);

    trackNavigator(send, 'browse.openroominfo', 'Results', roomName, roomId);
};

/** Searches every room for the tag. The tag is sent unquoted. */
export const searchRoomTag = (send: Send, tag: string) => performNavigatorSearch(send, HOTEL_VIEW_SEARCH_CODE, TAG_FILTER_PREFIX + tag);

/**
 * A free-text search, as `navigator/search/<text>` links ask for; the rentable bots' search skill
 * (14) uses one.
 */
export const searchNavigator = (send: Send, text: string) => performNavigatorSearch(send, HOTEL_VIEW_SEARCH_CODE, text);

/** The Me menu's rooms button. */
export const showOwnRooms = (send: Send) => performNavigatorSearch(send, MY_WORLD_SEARCH_CODE);

/**
 * The profile's rooms link: every room the user owns, in the All Rooms tab with the owner filter
 * selected and their name in the field.
 */
export const searchRoomsByOwner = (send: Send, userName: string) => performNavigatorSearch(send, HOTEL_VIEW_SEARCH_CODE, OWNER_FILTER_PREFIX + userName);

/**
 * Asks for the details of a room's group when the client does not have them yet (no window), so the
 * room info bubble can show the group's mode icons once they arrive.
 */
export const requestRoomGroupDetails = (send: Send, groupId: number) => {
    if ((groupId <= 0) || groupStore.getState().detailsById[groupId]) return;

    send(new GetHabboGroupDetailsComposer({ groupId, openDetails: false }));
};

/** The server answers with `FlatCreatedMessage`. */
export const createFlat = (send: Send, room: CreateFlatComposerType) => send(new CreateFlatComposer(room));

/** Tells the server the room is left. */
export const quitRoom = (send: Send) => send(new QuitComposer({}));

export const setRoomFavourite = (send: Send, roomId: number, favourite: boolean) => send(favourite
    ? new AddFavouriteRoomComposer({ roomId })
    : new DeleteFavouriteRoomComposer({ roomId }));

export const setHomeRoom = (send: Send, roomId: number) => send(new UpdateHomeRoomComposer({ roomId }));

/** A results block folded, remembered by the server. */
export const collapseNavigatorCategory = (send: Send, categoryName: string, filteringData: string) => {
    send(new NavigatorAddCollapsedCategoryComposer({ categoryName }));
    trackNavigator(send, 'browse.collapsecategory', 'Results', searchLogString(categoryName, filteringData));
};

export const expandNavigatorCategory = (send: Send, categoryName: string, filteringData: string) => {
    send(new NavigatorRemoveCollapsedCategoryComposer({ categoryName }));
    trackNavigator(send, 'browse.uncollapsecategory', 'Results', searchLogString(categoryName, filteringData));
};

/** A quick link for a search code and its filter. */
export const addNavigatorSavedSearch = (send: Send, searchCode: string, filter: string) => {
    send(new NavigatorAddSavedSearchComposer({ searchCode, filter }));
    trackNavigator(send, 'savedsearch.add', 'SavedSearch', searchLogString(searchCode, filter));
};

export const deleteNavigatorSavedSearch = (send: Send, searchId: number) => {
    send(new NavigatorDeleteSavedSearchComposer({ searchId }));
    trackNavigator(send, 'savedsearch.delete', 'SavedSearch');
};

/** A results block shown as rows or tiles. */
export const setNavigatorViewMode = (send: Send, categoryName: string, viewMode: number) => {
    send(new NavigatorSetSearchCodeViewModeComposer({ categoryName, viewMode }));
    trackNavigator(send, 'browse.toggleviewmode', 'ViewMode', '', viewMode);
};
