/**
 * The inventory window (`InventoryMainView`, `inventory_xml`): the tabs, the pages, and the trade
 * docked under the page while one runs.
 *
 * - `furni_by_room` shows only with `enable_furni_by_room_fetching`. Without it the `inventory/open`
 *   link does not open it either, and a window left on it shows the furni page.
 * - `collectibles` shows only with `web3trade.enabled` while a trade runs, and `bots` only with
 *   `inventory.bots.enabled`. There is no rentables tab, as rented furni are on the furni page.
 * - A trade disables every tab but furni and collectibles.
 * - Leaving a page, or closing the window on it, resets its unseen items.
 * - Changing the page takes the items out of the recycler's slots.
 * - A tab's unseen counter lies over the end of its caption, as in Flash, whose tab labels lack the
 *   `TITLE` tag it would widen them by.
 * - While a trade is docked the window drops to its least height, and it is left there once the
 *   trade goes.
 *
 * The pages are `useInventory<Page>Page` (`inventoryPage`).
 */
import { useEffect, useMemo, useRef } from 'react';

import { emptyRecycler, resetInventoryUnseenCounters } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { UnseenItemCategory, useInventoryActions, useInventoryTradingActive, useInventoryUnseenItemCount } from '#base/context/inventory';
import { useConfigBoolean, useTranslation, useWindowActions, useWindowParams, WindowParams } from '#base/context/system';
import { resizeFrame, TemplateBindings, TemplateItem, TemplateWindow, TemplateWindows, useTemplate, useTemplateLibrary } from '#base/theme';
import { getLowestPoint } from '#base/views/shared/flashWindowUtils';

import { INVENTORY_LIBRARY, InventoryPage, InventoryPageName, inventoryPagePath, inventoryTemplateId } from './inventoryPage';
import { InventoryTradingDock } from './trading/InventoryTradingDock';
import { useInventoryTradingDockHeight } from './trading/inventoryTradingLayout';
import { useInventoryBadgesPage } from './useInventoryBadgesPage';
import { useInventoryBotsPage } from './useInventoryBotsPage';
import { useInventoryCollectiblesPage } from './useInventoryCollectiblesPage';
import { useInventoryFurniByRoomPage } from './useInventoryFurniByRoomPage';
import { useInventoryFurniPage } from './useInventoryFurniPage';
import { useInventoryPetsPage } from './useInventoryPetsPage';

type InventoryTab = NonNullable<WindowParams<'inventory'>['tab']>;

/** The tabs in the layout's order. */
const TABS: readonly InventoryTab[] = [ 'furni', 'furni_by_room', 'collectibles', 'pets', 'badges', 'bots' ];

const FRAME_ID = 'inventory';

/** The counter's right edge is this far in from the tab's, and this far down. */
const COUNTER_MARGIN = 3;

/** The blend of what a trade disables. */
const DISABLED_ALPHA = 0.5;

/** The gap between `top_content` and the docked trade. */
const SUB_CONTENT_GAP = 5;

/** The `relative_vertical_scale_strech` flag, taken off `top_content` while a trade is docked. */
const VERTICAL_STRETCH = 2048;

const DEFAULT_VIEW_LOCATION = { x: 120, y: 150 };

const COUNTER_TEMPLATE = 'habbo-window-manager-com/unseen_item_counter_xml';

export const InventoryView = () => {
    const { tab: requestedTab = 'furni' } = useWindowParams('inventory');
    const { toggleWindow, showWindow, updateWindowParams } = useWindowActions();
    const allowScaling = useConfigBoolean('inventory.allow.scaling');
    const botsEnabled = useConfigBoolean('inventory.bots.enabled');
    const furniByRoomEnabled = useConfigBoolean('enable_furni_by_room_fetching');
    const activeTab = ((requestedTab === 'furni_by_room') && !furniByRoomEnabled) ? 'furni' : requestedTab;
    const web3TradeEnabled = useConfigBoolean('web3trade.enabled');
    // Either trade.
    const tradingActive = useInventoryTradingActive();
    const dockHeight = useInventoryTradingDockHeight();
    const unseenCounts: Partial<Record<InventoryTab, number>> = {
        furni: useInventoryUnseenItemCount(UnseenItemCategory.OWNED_FURNI),
        pets: useInventoryUnseenItemCount(UnseenItemCategory.PET),
        badges: useInventoryUnseenItemCount(UnseenItemCategory.BADGE),
        bots: useInventoryUnseenItemCount(UnseenItemCategory.BOT),
    };
    const templates = useTemplateLibrary(INVENTORY_LIBRARY);
    const counterTemplate = useTemplate(COUNTER_TEMPLATE);
    const { send } = useWebSocketContext();
    const t = useTranslation();

    const docked = dockHeight > 0;

    const frame = useMemo(() => ({
        id: FRAME_ID,
        defaultPosition: DEFAULT_VIEW_LOCATION,
        resizeDirection: (allowScaling && !docked) ? 'y' as const : 'none' as const,
        onClose: () => toggleWindow('inventory'),
    }), [ allowScaling, docked, toggleWindow ]);

    // The toolbar reopens the window on this page.
    const { setLastPage } = useInventoryActions();

    useEffect(() => {
        if (activeTab !== 'collectibles') setLastPage(activeTab);
    }, [ activeTab, setLastPage ]);

    // Resets the unseen items of the page left on a switch, and of the showing page on close.
    useEffect(() => () => resetInventoryUnseenCounters(send, activeTab), [ send, activeTab ]);

    // Changing the page empties the recycler's slots.
    const pageInRecycler = useRef(activeTab);

    useEffect(() => {
        if (pageInRecycler.current === activeTab) return;

        pageInRecycler.current = activeTab;
        emptyRecycler();
    }, [ activeTab ]);

    // Drops the window to its least height while a trade is docked, which it keeps once the trade
    // goes.
    const windowTemplate = templates?.[inventoryTemplateId('inventory_xml')];

    useEffect(() => {
        const leastHeight = windowTemplate?.elements[0]?.limits?.[2];

        if (docked && leastHeight) resizeFrame(FRAME_ID, { width: windowTemplate.width, height: leastHeight });
    }, [ docked, windowTemplate ]);

    const pageContext = (page: InventoryPageName) => ({ active: !!templates && (activeTab === page), templates: templates ?? {} });
    const pages: Record<InventoryPageName, InventoryPage> = {
        furni: useInventoryFurniPage(pageContext('furni')),
        furni_by_room: useInventoryFurniByRoomPage(pageContext('furni_by_room')),
        collectibles: useInventoryCollectiblesPage(pageContext('collectibles')),
        pets: useInventoryPetsPage(pageContext('pets')),
        bots: useInventoryBotsPage(pageContext('bots')),
        badges: useInventoryBadgesPage(pageContext('badges')),
    };

    if (!templates) return null;

    const shownTabs = TABS.filter((tab) => {
        if (tab === 'furni_by_room') return furniByRoomEnabled;

        if (tab === 'collectibles') return web3TradeEnabled && tradingActive;
        if (tab === 'bots') return botsEnabled;

        return true;
    });

    /** A tab, with a counter while it has unseen items, and disabled by a trade. */
    const tabItem = (tab: InventoryTab): TemplateItem => {
        const count = unseenCounts[tab] ?? 0;
        const disabled = tradingActive && (tab !== 'furni') && (tab !== 'collectibles');
        // The By Room tab's caption is set on the tab and on its label.
        const caption = (tab === 'furni_by_room') ? t('inventory.furnibyroom.title', 'By Room') : undefined;

        return {
            key: tab,
            from: `tabs/${tab}`,
            bindings: {
                ...(caption ? { furni_by_room_tab_caption: { caption } } : {}),
                '': {
                    caption,
                    selected: activeTab === tab,
                    alpha: disabled ? DISABLED_ALPHA : undefined,
                    onPointerTap: disabled ? undefined : () => (activeTab !== tab) && updateWindowParams('inventory', { tab }),
                    added: (counterTemplate && (count > 0)) ? [ { key: 'counter', from: counterTemplate, bindings: { count: { caption: String(count), setCaptionAfterBuild: true } } } ] : undefined,
                },
            },
        };
    };

    const bindings: TemplateBindings = {
        tabs: { items: shownTabs.map(tabItem) },
        empty_container: { visible: pages[activeTab].state === 'empty' },
        loading_container: { visible: pages[activeTab].state === 'loading' },
        open_catalog_btn: { onPointerTap: () => showWindow('catalog') },
        subContentArea: { visible: docked, keepMounted: true, children: <InventoryTradingDock activeTab={activeTab} /> },
    };

    for (const [ page, view ] of Object.entries(pages) as [ InventoryPageName, InventoryPage ][]) {
        bindings[inventoryPagePath(page)] = { visible: page === activeTab };

        Object.assign(bindings, view.bindings);
    }

    const arrange = (windows: TemplateWindows) => {
        const { find, root } = windows;

        for (const tab of shownTabs) {
            const counter = find(`tabs/${tab}/unseen_item_container`);
            const button = find(`tabs/${tab}`);

            if (!counter || !button) continue;

            counter.setX(button.width - counter.width - COUNTER_MARGIN);
            counter.setY(COUNTER_MARGIN);
        }

        pages[activeTab].arrange?.(windows);

        const window = root();
        const top = find('top_content');
        const sub = find('subContentArea');

        if (!window || !top || !sub?.parent) return;

        if (!docked) {
            sub.setHeight(0);

            return;
        }

        window.setHeight(window.minHeight);
        top.setParamFlag(VERTICAL_STRETCH, false);
        sub.setY(top.y + top.height + SUB_CONTENT_GAP);
        sub.setHeight(dockHeight);
        window.setHeight(window.height - sub.parent.height + getLowestPoint(sub.parent, true));
    };

    return (
        <TemplateWindow
            id={inventoryTemplateId('inventory_xml')}
            frame={frame}
            bindings={bindings}
            arrange={arrange}
        />
    );
};
