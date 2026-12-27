/**
 * The wired menu's controller (`WiredMenuController`) and its monitor, settings and chests tabs. The
 * inspection and variable overview tabs and the room log window have their own command files. The
 * state is `WiredMenuSlice`.
 *
 * The tab's view ticks `pollWiredMenuTab` while it is up, in place of Flash's per-frame `update()`.
 *
 * Play test mode reaches the room through `RoomSessionSlice.playTestMode`: `setWiredPlayTestMode`
 * writes it on every call, even with no change, as in Flash, and `bridgeWiredRoomLifecycle` on each
 * new room. What reads it: the session's controller level (`None` while testing),
 * `useRoomObjectModify` / `useRoomObjectInteraction` and the furni, pet and rentable bot infostands'
 * buttons.
 */
import type { IWiredErrorLogsError, IWiredTransactionLogList } from '@nitrodevco/nitro-packets';
import { LockAllChestsComposer, ProgressTreasureHuntComposer, WiredClearErrorLogsComposer, WiredGetErrorLogsComposer, WiredGetRoomSettingsComposer, WiredGetRoomStatsComposer, WiredSetRoomSettingsComposer, WiredTransactionGetRoomLogsComposer, WiredTransactionLogListType, WiredUpdateRoomComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { notificationStore } from '#base/context/notifications';
import { getRoom, roomStore } from '#base/context/room';
import { systemStore } from '#base/context/system';
import { isViewingWiredMenuTab, WIRED_MENU_NOTIFIED_ERRORS, WIRED_MENU_TAB_CHESTS, WIRED_MENU_TAB_INSPECTION, WIRED_MENU_TAB_MONITOR, WIRED_MENU_TAB_OVERVIEW, WIRED_MENU_TABS, WIRED_ROOM_LOGS_FRAME_ID, WiredMenuWindowParams, WiredPreferences, wiredStore } from '#base/context/wired';

import { clearWiredInspectionHighlights, inspectWiredFurni, inspectWiredUser, pollWiredInspection, startViewingWiredInspection, stopViewingWiredInspection } from './wiredMenuInspectionCommands';
import { jumpToWiredVariableByName, pollWiredOverview, startViewingWiredOverview, stopViewingWiredOverview } from './wiredMenuOverviewCommands';
import { sendWiredPreferences, setWiredUiStyle } from './wiredPreferencesCommands';
import { openWiredRoomLogs } from './wiredRoomLogsCommands';

const POLL_MONITOR_MS = 500;
const CLEAR_LOGS_TIMEOUT_MS = 4000;
const POLL_PREVIEW_MS = 20000;
/** How long the chest buttons wait after a lock or unlock. */
const LOCK_TIMEOUT_MS = 500;
export const WIRED_CHESTS_PREVIEW_AMOUNT = 10;
const TRANSACTIONS_FIRST_PAGE = 1;
/** The page size "view in detail" asks the transaction log window for. */
const TRANSACTIONS_PAGE_SIZE = 25;

const notifyPlayTest = (key: string) => notificationStore.getState().addNotification(`\${${key}}`, 'info', 'icon_wired_notification_png', 'wiredmenu/open/settings');

/**
 * The first time the menu is shown in a room every tab is built, and building the settings tab asks
 * for the room's settings. Nothing else is asked for until a tab is viewed.
 */
export const initializeWiredMenu = (send: Send) => {
    const { menuInitialized, patchWiredMenu } = wiredStore.getState();

    if (menuInitialized) return;

    patchWiredMenu({ menuInitialized: true });

    send(new WiredGetRoomSettingsComposer({}));
};

/** An unknown or disabled tab is ignored. */
export const selectWiredMenuTab = (tabId: string) => {
    const config = WIRED_MENU_TABS.find(tab => tab.id === tabId);

    if (!config || !config.enabled) return;

    wiredStore.getState().patchWiredMenu({ menuActiveTab: tabId });
};

/**
 * Follows a menu link once the menu is up: the linked tab is selected, and the link routed into it:
 * a furni (source 0) or user (source 1) is inspected, pinned, or a variable is jumped to by name.
 * Both only act when the tab really is the active one afterwards. `wiredmenu/logs` asks for the room
 * log, or brings its window to the front when it is already up.
 */
export const routeWiredMenuLink = (send: Send, { tab, inspect, variableName, logs }: WiredMenuWindowParams) => {
    if (tab !== undefined) selectWiredMenuTab(tab);

    const activeTab = wiredStore.getState().menuActiveTab;

    if (inspect && (tab === WIRED_MENU_TAB_INSPECTION) && (activeTab === WIRED_MENU_TAB_INSPECTION)) {
        if (inspect.sourceType === 0) inspectWiredFurni(send, inspect.id, true);
        else if (inspect.sourceType === 1) inspectWiredUser(send, inspect.id, true);
    }

    if ((variableName !== undefined) && (tab === WIRED_MENU_TAB_OVERVIEW) && (activeTab === WIRED_MENU_TAB_OVERVIEW)) jumpToWiredVariableByName(send, variableName);

    if (logs) {
        if (wiredStore.getState().roomLogsVisible) systemStore.getState().bringWindowToFront(WIRED_ROOM_LOGS_FRAME_ID);
        else openWiredRoomLogs(send);
    }
};

/** The window went on or off the desktop. */
export const setWiredMenuViewing = (menuViewing: boolean) => wiredStore.getState().patchWiredMenu({ menuViewing });

/**
 * On a permissions change or room dispose, the window goes, the tabs forget everything and whatever
 * they lit up in the room goes dark.
 */
export const disposeWiredMenu = () => {
    const { menuInitialized, resetWiredMenu } = wiredStore.getState();

    systemStore.getState().hideWindow('wired_menu');

    if (!menuInitialized) return;

    clearWiredInspectionHighlights();
    getRoom()?.objectHighLighter.clearVariableHolders();
    resetWiredMenu();
};

export const startViewingWiredMenuTab = (send: Send, tabId: string) => {
    switch (tabId) {
        case WIRED_MENU_TAB_MONITOR: startViewingWiredMonitor(send); break;
        case WIRED_MENU_TAB_OVERVIEW: startViewingWiredOverview(send); break;
        case WIRED_MENU_TAB_INSPECTION: startViewingWiredInspection(send); break;
        case WIRED_MENU_TAB_CHESTS: startViewingWiredChests(send); break;
    }
};

export const stopViewingWiredMenuTab = (tabId: string) => {
    switch (tabId) {
        case WIRED_MENU_TAB_OVERVIEW: stopViewingWiredOverview(); break;
        case WIRED_MENU_TAB_INSPECTION: stopViewingWiredInspection(); break;
    }
};

export const pollWiredMenuTab = (send: Send, tabId: string) => {
    if (!isViewingWiredMenuTab(tabId)) return;

    switch (tabId) {
        case WIRED_MENU_TAB_MONITOR: pollWiredMonitor(send); break;
        case WIRED_MENU_TAB_OVERVIEW: pollWiredOverview(send); break;
        case WIRED_MENU_TAB_INSPECTION: pollWiredInspection(send); break;
        case WIRED_MENU_TAB_CHESTS: pollWiredChests(send); break;
    }
};

/**
 * `notify` is the settings tab and `:playtest` changing it (with a notification that links back to
 * the settings); `save` also sends the preferences.
 */
export const setWiredPlayTestMode = (send: Send, playTestMode: boolean, notify: boolean = false, save: boolean = false) => {
    const state = wiredStore.getState();

    if (getRoom()) roomStore.getState().setPlayTestMode(playTestMode);

    if ((state.playTestMode === playTestMode) || !notify) return;

    state.setWiredPreferences({ playTestMode });

    notifyPlayTest(`wiredmenu.settings.preferences.notification.playtest.${playTestMode ? 'enabled' : 'disabled'}`);

    if (save) sendWiredPreferences(send);
};

/** The `:playtest` chat command. */
export const switchWiredPlayTestMode = (send: Send) => setWiredPlayTestMode(send, !wiredStore.getState().playTestMode, true, true);

/** Rights in a room while testing: a reminder that play test mode is on. */
export const onWiredYouAreController = () => {
    if (getRoom() && wiredStore.getState().playTestMode) notifyPlayTest('wiredmenu.settings.preferences.notification.playtest');
};

/** Only the codes Flash lists are shown. */
export const onWiredMenuError = (errorCode: number) => {
    if (!WIRED_MENU_NOTIFIED_ERRORS.includes(errorCode)) return;

    notificationStore.getState().addNotification(`\${wiredmenu.error_message.${errorCode}}`, 'info', 'icon_wired_error_png');
};

/** A preference checkbox or the style menu changed. All the preferences are sent. */
export const changeWiredMenuPreferences = (send: Send, changes: Partial<Pick<WiredPreferences, 'wiredMenuButton' | 'wiredInspectButton' | 'playTestMode' | 'showAllNotifications' | 'wiredUiStyle'>>) => {
    const state = wiredStore.getState();
    const { playTestMode, wiredUiStyle, ...rest } = changes;

    state.setWiredPreferences(rest);

    if (playTestMode !== undefined) setWiredPlayTestMode(send, playTestMode, true);
    if (wiredUiStyle !== undefined) setWiredUiStyle(wiredUiStyle);

    sendWiredPreferences(send);
};

/* ------------------------------------------------------------------ monitor */

const requestWiredMonitorData = (send: Send) => {
    wiredStore.getState().patchWiredMenu({ monitorRequestedAt: performance.now() });

    send(new WiredGetRoomStatsComposer({}));
    send(new WiredGetErrorLogsComposer({}));
};

/** The statistics and the error log are fetched afresh, behind the loading view. */
const startViewingWiredMonitor = (send: Send) => {
    wiredStore.getState().patchWiredMenu({ monitorStats: null, monitorErrors: null });

    requestWiredMonitorData(send);
};

const pollWiredMonitor = (send: Send) => {
    if (wiredStore.getState().monitorRequestedAt < (performance.now() - POLL_MONITOR_MS)) requestWiredMonitorData(send);
};

/** The button stays disabled for `CLEAR_LOGS_TIMEOUT_MS`. */
export const clearWiredErrorLogs = (send: Send) => {
    const { patchWiredMenu } = wiredStore.getState();

    patchWiredMenu({ monitorClearing: true });

    send(new WiredClearErrorLogsComposer({}));

    setTimeout(() => wiredStore.getState().patchWiredMenu({ monitorClearing: false }), CLEAR_LOGS_TIMEOUT_MS);
};

/** A click on the panicking Frank's face is a step of the `wf15` treasure hunt, named by the bitmap. */
export const progressWiredMonitorTreasureHunt = (send: Send) => send(new ProgressTreasureHuntComposer({ huntId: 'wf15', token: 'wired_monitor_element2_png' }));

/** The error's details, in `WiredErrorInfoView`. */
export const showWiredErrorInfo = (error: IWiredErrorLogsError | undefined) => wiredStore.getState().patchWiredMenu({ monitorErrorInfo: error });

/* ------------------------------------------------------------------ settings */

/** One bit of either mask, saved at once. */
export const setWiredPermission = (send: Send, mask: 'modify' | 'read', level: number, selected: boolean) => {
    const { settingsModifyMask, settingsReadMask, settingsTimezone, patchWiredMenu } = wiredStore.getState();
    const bit = (1 << level);
    const current = (mask === 'modify') ? settingsModifyMask : settingsReadMask;
    const next = selected ? (current | bit) : (current & ~bit);
    const modifyPermissionMask = (mask === 'modify') ? next : settingsModifyMask;
    const readPermissionMask = (mask === 'read') ? next : settingsReadMask;

    patchWiredMenu({ settingsModifyMask: modifyPermissionMask, settingsReadMask: readPermissionMask });

    send(new WiredSetRoomSettingsComposer({ modifyPermissionMask, readPermissionMask, timezone: settingsTimezone ?? '' }));
};

export const setWiredTimezone = (send: Send, timezone: string) => {
    const { settingsModifyMask, settingsReadMask, patchWiredMenu } = wiredStore.getState();

    patchWiredMenu({ settingsTimezone: timezone });

    send(new WiredSetRoomSettingsComposer({ modifyPermissionMask: settingsModifyMask, readPermissionMask: settingsReadMask, timezone }));
};

/** The room's wired is reloaded, no questions asked. */
export const reloadWiredRoom = (send: Send) => send(new WiredUpdateRoomComposer({ rollback: false }));

/**
 * After a confirmation, the room goes back to how it was at the last reload. Flash paints the
 * confirmation's title bar red; the system dialogs have one look.
 */
export const rollbackWiredRoom = (send: Send) => {
    const { showConfirm, interpolate } = systemStore.getState();

    showConfirm(interpolate('${wiredmenu.settings.room_state.roll_back}'), interpolate('${wiredmenu.settings.room_state.roll_back.warning}'), () => send(new WiredUpdateRoomComposer({ rollback: true })));
};

/* ------------------------------------------------------------------ chests */

const requestWiredChestsPreview = (send: Send) => {
    wiredStore.getState().patchWiredMenu({ chestsRequestedAt: performance.now() });

    send(new WiredTransactionGetRoomLogsComposer({ pageSize: WIRED_CHESTS_PREVIEW_AMOUNT, page: TRANSACTIONS_FIRST_PAGE }));
};

const startViewingWiredChests = (send: Send) => {
    wiredStore.getState().patchWiredMenu({ chestsPreview: null });

    requestWiredChestsPreview(send);
};

/** The preview every 20 s, and the chest buttons back once a lock has had its time. */
const pollWiredChests = (send: Send) => {
    const { chestsRequestedAt, chestsLockPending, chestsLockAt, chestsPreview, patchWiredMenu } = wiredStore.getState();
    const now = performance.now();

    if (chestsRequestedAt < (now - POLL_PREVIEW_MS)) requestWiredChestsPreview(send);

    if ((chestsPreview !== null) && chestsLockPending && (chestsLockAt < (now - LOCK_TIMEOUT_MS))) patchWiredMenu({ chestsLockPending: false });
};

/** Only the first page of the room's log at the preview's size is the preview. */
export const onWiredChestsTransactionLogs = (logs: IWiredTransactionLogList) => {
    if ((logs.amount !== WIRED_CHESTS_PREVIEW_AMOUNT) || (logs.currentPage !== TRANSACTIONS_FIRST_PAGE) || (Number(logs.logListType) !== Number(WiredTransactionLogListType.Room))) return;

    wiredStore.getState().patchWiredMenu({ chestsPreview: logs.logs });
};

const startWiredChestsLockTimeout = () => wiredStore.getState().patchWiredMenu({ chestsLockPending: true, chestsLockAt: performance.now() });

/** The user's own chests in this room. */
export const lockOwnWiredChests = (send: Send, lock: boolean) => {
    send(new LockAllChestsComposer({ lock, all: false }));

    startWiredChestsLockTimeout();
};

/** Every chest in the room, after a confirmation. */
export const lockAllWiredChests = (send: Send) => {
    const { showConfirm, interpolate } = systemStore.getState();

    showConfirm(interpolate('${wiredmenu.chests.chest_control.lock_all.warning.title}'), interpolate('${wiredmenu.chests.chest_control.lock_all.warning.desc}'), () => {
        send(new LockAllChestsComposer({ lock: true, all: true }));

        startWiredChestsLockTimeout();
    });
};

export const viewWiredChestsLogsInDetail = (send: Send) => send(new WiredTransactionGetRoomLogsComposer({ pageSize: TRANSACTIONS_PAGE_SIZE, page: 1 }));
