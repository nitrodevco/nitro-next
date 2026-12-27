/**
 * The wired menu window, "wired creator tools" (`WiredMenuView`): the frame, tabs, header and the
 * active tab's body, under a loading view while the tab waits for its data.
 *
 * Each tab draws its own `<id>_container` out of this template (`TemplateWindow`'s `part`), so here
 * the containers are all hidden and the active tab's is drawn in `body_container`.
 *
 * Mounting marks the menu as viewed and starts the active tab, and unmounting stops it. The tab is
 * ticked every 100 ms for its polls, where Flash checked them every frame.
 */
import { useEffect } from 'react';

import { initializeWiredMenu, pollWiredMenuTab, selectWiredMenuTab, setWiredMenuViewing, startViewingWiredMenuTab, stopViewingWiredMenuTab } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useTranslation, useWindowActions } from '#base/context/system';
import { useWiredStore, WIRED_INSPECTION_STATE_AWAITING_VARIABLES, WIRED_INSPECTION_STATE_FETCHING, WIRED_MENU_TAB_CHESTS, WIRED_MENU_TAB_INSPECTION, WIRED_MENU_TAB_MONITOR, WIRED_MENU_TAB_OVERVIEW, WIRED_MENU_TAB_SETTINGS, WIRED_MENU_TABS } from '#base/context/wired';
import { useWiredMenuLinkRequest } from '#base/hooks';
import { Region, TemplateWindow, TemplateWindows } from '#base/theme';

import { WiredMenuChestsTab } from './WiredMenuChestsTab';
import { WiredMenuInspectionTab } from './WiredMenuInspectionTab';
import { WiredMenuMonitorTab } from './WiredMenuMonitorTab';
import { WiredMenuOverviewTab } from './WiredMenuOverviewTab';
import { WiredMenuSettingsTab } from './WiredMenuSettingsTab';

const FRAME_WIDTH = 500;
/** How often the active tab's `update` runs, in ms. */
const TAB_TICK_MS = 100;
/**
 * Disabled tabs' buttons take no room; the enabled ones get an equal share of the selector,
 * truncated as Flash's `int` width truncates it.
 */
const alignTabs = ({ find }: TemplateWindows) => {
    const enabled = WIRED_MENU_TABS.filter(tab => tab.enabled).length;

    for (const tab of WIRED_MENU_TABS) {
        const button = find(`top_view_${tab.id}_button`);

        if (!button) continue;

        button.setWidth(tab.enabled ? Math.trunc((button.parent?.width ?? FRAME_WIDTH) / enabled) : 0);
    }
};

const useWiredMenuTabLoading = (tabId: string): boolean => {
    const monitorLoading = useWiredStore(x => (x.monitorStats === null) || (x.monitorErrors === null));
    const overviewLoading = useWiredStore(x => x.overviewVariables === null);
    const inspectionLoading = useWiredStore(x => (x.inspectionState === WIRED_INSPECTION_STATE_FETCHING) || (x.inspectionState === WIRED_INSPECTION_STATE_AWAITING_VARIABLES));
    const chestsLoading = useWiredStore(x => x.chestsPreview === null);
    const settingsLoading = useWiredStore(x => (x.settingsModifyMask === -1) || (x.settingsReadMask === -1) || (x.settingsTimezone === null));

    switch (tabId) {
        case WIRED_MENU_TAB_MONITOR: return monitorLoading;
        case WIRED_MENU_TAB_OVERVIEW: return overviewLoading;
        case WIRED_MENU_TAB_INSPECTION: return inspectionLoading;
        case WIRED_MENU_TAB_CHESTS: return chestsLoading;
        case WIRED_MENU_TAB_SETTINGS: return settingsLoading;
        default: return false;
    }
};

export const WiredMenuView = () => {
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const { hideWindow } = useWindowActions();
    const activeTab = useWiredStore(x => x.menuActiveTab);
    const loading = useWiredMenuTabLoading(activeTab);

    useEffect(() => {
        initializeWiredMenu(send);
        setWiredMenuViewing(true);

        return () => setWiredMenuViewing(false);
    }, [ send ]);

    useEffect(() => {
        startViewingWiredMenuTab(send, activeTab);

        const timer = setInterval(() => pollWiredMenuTab(send, activeTab), TAB_TICK_MS);

        return () => {
            clearInterval(timer);
            stopViewingWiredMenuTab(activeTab);
        };
    }, [ send, activeTab ]);

    // After the tab has started, as a link may select another tab and act on it.
    useWiredMenuLinkRequest();

    return (
        <TemplateWindow
            id="habbo-user-defined-room-events-com/wired_menu_view_xml"
            frame={{ id: 'wiredmenu_frame', defaultPosition: { x: 36, y: 35 }, onClose: () => hideWindow('wired_menu') }}
            arrange={alignTabs}
            bindings={{
                '': { caption: t(loading ? 'wiredmenu.title.loading' : 'wiredmenu.title') },
                ...Object.fromEntries(WIRED_MENU_TABS.map(tab => [
                    `top_view_${tab.id}_button`,
                    { visible: tab.enabled, selected: tab.id === activeTab, onPointerTap: () => selectWiredMenuTab(tab.id) },
                ])),
                ...Object.fromEntries(WIRED_MENU_TABS.map(tab => [ `${tab.id}_container`, { visible: false } ])),
                header_title: { caption: t(`wiredmenu.${activeTab}.title`, activeTab) },
                loading_view: { visible: false },
                body_container: {
                    children: (
                        <>
                            {(activeTab === WIRED_MENU_TAB_MONITOR) && <WiredMenuMonitorTab />}
                            {(activeTab === WIRED_MENU_TAB_OVERVIEW) && <WiredMenuOverviewTab />}
                            {(activeTab === WIRED_MENU_TAB_INSPECTION) && <WiredMenuInspectionTab />}
                            {(activeTab === WIRED_MENU_TAB_CHESTS) && <WiredMenuChestsTab />}
                            {(activeTab === WIRED_MENU_TAB_SETTINGS) && <WiredMenuSettingsTab />}
                            {loading && (
                                // Covers the body and swallows its clicks.
                                <Region
                                    backgroundColor="#e9e9e1"
                                    backgroundAlpha={0.6}
                                    onPointerDown={event => event.stopPropagation()}
                                    layout={{ position: 'absolute', left: 0, top: 0, width: FRAME_WIDTH, height: 382 }}
                                />
                            )}
                        </>
                    ),
                },
            }}
        />
    );
};
