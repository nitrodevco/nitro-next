/**
 * The catalogue window (`HabboCatalog`): `catalog_ubuntu_with_tabs`, or `catalog_ubuntu` with no
 * tabs for the Builders Club catalogue.
 * - The navigation list holds the selected category's children, an open branch followed by its child
 *   list; while searching, the matching pages.
 * - While a page is on its way the title reads `${generic.loading}` and a mask covers the window.
 *   The search itself is local and never waits.
 * - A page that leaves less than 130px to its left (`frontpage_featured`) hides the search and the
 *   navigation.
 */
import { CatalogTypeEnum, ICatalogNode } from '@nitrodevco/nitro-api';
import { Container as PixiContainer } from 'pixi.js';
import { useEffect, useState } from 'react';

import { refreshBuilderStatus, updateBuilderStatus } from '#base/commands';
import { CATALOG_HEADER_DESCRIPTION, CATALOG_HEADER_IMAGE, CatalogPage, getCatalogPageImage, getCatalogPageText, getCatalogWindowName, isNonTabbedCatalog, useCatalogRootNode, useCatalogStore, useCatalogStoreApi, useCatalogType } from '#base/context/catalog';
import { useConfigBoolean, useConfigValue, useTranslation } from '#base/context/system';
import { useCatalogNavigation, useWindowVisibility } from '#base/hooks';
import { Box, findTemplateChild, TemplateBindings, TemplateItem, TemplateWindow, TemplateWindows, templateWrapperOf, useLayoutSize, useTemplateLibrary, useTemplateWindowRect } from '#base/theme';
import { GetFriendlyTime } from '#base/utils';

import { useCatalogSearch } from './navigation/useCatalogSearch';
import { CatalogPageView } from './page/CatalogPageView';
import { CATALOG_LIBRARY, catalogTemplateId, resolveCatalogPageTemplate } from './page/catalogTemplates';

/** The Builders Club window is this much taller. */
const BUILDERS_CLUB_EXTRA_HEIGHT = 15;

/** The gap right of `layoutContainer`, and the room the left pane needs. */
const LAYOUT_CONTAINER_RIGHT_GAP = 8;
const LEFT_PANE_MIN_X = 130;

/** The frame's and the header's colours, per mode. */
const BUILDER_FRAME_COLOR = 16758076;
const NORMAL_FRAME_COLOR = 4296112;
// The header's two windows are `background` fills, which take the colour's alpha byte: without it
// they are drawn fully transparent.
const BUILDER_HEADER_BORDER = 0xff4e4844;
const BUILDER_HEADER_BODY = 0xff2d2724;

/** The builder status refreshes at most this often, in milliseconds. */
const BUILDER_STATUS_UPDATE_INTERVAL = 500;

/** Status values are shown bold and orange. */
const builderStatusValue = (value: string) => `<font color="#ff8d00"><b>${value}</b></font>`;

/**
 * `layoutContainer`'s laid-out height, which the page takes: the window layout's from the start, so
 * the page is not laid out and drawn a second time at its template's height first, then the drawn
 * box's.
 */
const CatalogLayoutContainer = () => {
    const [ node, setNode ] = useState<PixiContainer | null>(null);
    const { height } = useLayoutSize(node);
    const laidOut = useTemplateWindowRect();

    return (
        <Box
            ref={setNode}
            layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}
        >
            <CatalogPageView height={height || laidOut?.height || undefined} />
        </Box>
    );
};

export const CatalogView = () => {
    const rootNode = useCatalogRootNode();
    const activeNodes = useCatalogStore(x => x.activeNodes);
    const openNodes = useCatalogStore(x => x.openNodes);
    const catalogType = useCatalogType();
    const isBusy = useCatalogStore(x => x.isBusy);
    const activePage = useCatalogStore(x => x.activePage);
    const searchResult = useCatalogStore(x => x.searchResult);
    const searchParameters = useCatalogStore(x => x.searchParameters);
    const builderIsMember = useCatalogStore(x => x.builderIsMember);
    const builderIsInGrace = useCatalogStore(x => x.builderIsInGrace);
    const builderStatusSecondsLeft = useCatalogStore(x => x.builderStatusSecondsLeft);
    const builderFurniCount = useCatalogStore(x => x.builderFurniCount);
    const builderFurniLimit = useCatalogStore(x => x.builderFurniLimit);
    const store = useCatalogStoreApi();
    const { activateNode } = useCatalogNavigation();
    const windowName = getCatalogWindowName(catalogType);
    const { hide } = useWindowVisibility(windowName);
    const catalogIconUrl = useConfigValue<string>('catalog.icons.url') ?? '';
    const catalogImageUrl = useConfigValue<string>('asset.urls.catalog') ?? '';
    const isDeepHierarchy = useConfigBoolean('catalog.deep.hierarchy');
    const templates = useTemplateLibrary(CATALOG_LIBRARY);
    const { searchValue, setSearchValue } = useCatalogSearch();
    const [ hoveredNode, setHoveredNode ] = useState<ICatalogNode>();
    const t = useTranslation();
    const isBuilder = (catalogType === CatalogTypeEnum.BuildersClub);
    const nonTabbed = isNonTabbedCatalog(catalogType);
    const [ frame ] = useState(() => ({ id: windowName, defaultPosition: { x: 20, y: 20 }, resizeDirection: 'y' as const, onClose: hide }));

    useEffect(() => {
        if (!isBuilder) return;

        refreshBuilderStatus(store);

        const interval = setInterval(() => updateBuilderStatus(store), BUILDER_STATUS_UPDATE_INTERVAL);

        return () => clearInterval(interval);
    }, [ isBuilder, store ]);

    // As in Flash, the window shows at once and is filled in when the index comes.
    if (!templates) return null;

    const mode = isBuilder ? 'builders_club' : 'normal';
    const windowTemplateId = catalogTemplateId(nonTabbed ? 'catalog_ubuntu' : 'catalog_ubuntu_with_tabs');
    const windowTemplate = templates[windowTemplateId];
    const pageTemplateId = activePage ? resolveCatalogPageTemplate(templates, activePage.layoutCode) : undefined;
    const pageWidth = pageTemplateId ? templates[pageTemplateId].width : undefined;
    const leftPaneVisible = (pageWidth === undefined) || ((windowTemplate.width - pageWidth - LAYOUT_CONTAINER_RIGHT_GAP) >= LEFT_PANE_MIN_X);

    const activeNode = activeNodes.find(x => x.pageId === activePage?.pageId);
    const headerImage = getCatalogPageImage(activePage, CATALOG_HEADER_IMAGE) ?? 'catalog_header_roombuilder';
    // The icon is set only for a page of the index: the search page leaves the one of the page before it.
    const headerNode = (activePage?.mode === CatalogPage.MODE_SEARCH) ? activeNodes[activeNodes.length - 1] : activeNode;
    const headerIcon = activePage?.isBuilderPage ? '193' : (headerNode?.icon.toString() ?? '1');
    const builderStatus = t(`builder.header.status.${builderIsMember ? 'member' : (builderIsInGrace ? 'grace' : 'trial')}`);
    const builderDuration = (builderIsMember || builderIsInGrace) ? GetFriendlyTime(t, builderStatusSecondsLeft) : builderStatus;

    /** A top item at depth 1 (to 2 with the deep hierarchy), a sub item below. */
    const isTopItem = (depth: number) => (isDeepHierarchy ? (depth <= 2) : (depth === 1));

    /**
     * A search leaves no row active until a node is activated again, and only that node gets the
     * active look.
     */
    const searchActiveNode = (searchResult && (activeNodes !== searchResult.deactivatedNodes)) ? activeNodes[activeNodes.length - 1] : undefined;

    /** A row's height is its template's, so a theme's taller rows (a patch's `height`) are not cut. */
    const topRowHeight = findTemplateChild(windowTemplate.elements, `${mode}_topitem_template`)?.height ?? 0;
    const subRowHeight = findTemplateChild(windowTemplate.elements, `${mode}_subitem_template`)?.height ?? 0;

    /** An open branch's child list is as tall as its rows and their own open lists. */
    const childListHeight = (node: ICatalogNode): number => node.children.reduce((height, child) => (child.visible
        ? height + (isTopItem(child.depth) ? topRowHeight : subRowHeight) + ((openNodes.includes(child) && child.children.length) ? childListHeight(child) : 0)
        : height), 0);

    /**
     * A navigation list row at `depth` (the node's own, or in a search its list's), followed by an
     * open branch's list.
     */
    const nodeItems = (node: ICatalogNode, depth: number, key: string, inSearch: boolean): TemplateItem[] => {
        const top = isTopItem(depth);
        const look = (inSearch ? (node === searchActiveNode) : activeNodes.includes(node)) || (hoveredNode === node);
        const open = !inSearch && openNodes.includes(node) && (node.children.length > 0);
        const row: TemplateItem = {
            key,
            from: `${mode}_${top ? 'topitem' : 'subitem'}_template`,
            bindings: {
                '': {
                    onPointerTap: () => activateNode(node),
                    onPointerOver: () => setHoveredNode(node),
                    onPointerOut: () => setHoveredNode(current => (current === node ? undefined : current)),
                },
                '#SELECTION_HILIGHT': { visible: look },
                // The active look is white with the template's etching; the inactive one has the
                // row's own colour and no etching.
                '#ITEM_TITLE': { caption: node.localization, ...(look ? { color: 0xffffff } : { etchingColor: 0 }) },
                icon: { visible: !(isDeepHierarchy && depth === 1), asset: catalogIconUrl.replace('%name%', node.icon.toString()) },
                '#DOWNBTN': { visible: node.children.length > 0, style: open ? '7' : '5' },
            },
            // The deep hierarchy steps the icon and title 6px right per level past 3, and at depth 1 starts the title at 0.
            arrange: isDeepHierarchy
                ? ({ find }) => {
                        if (depth === 1) find('#ITEM_TITLE')?.setX(0);

                        if (depth > 3) {
                            find('icon')?.setX(15 + (6 * (depth - 3)));
                            find('#ITEM_TITLE')?.setX(42 + (6 * (depth - 3)));
                        }
                    }
                : undefined,
        };

        if (!open) return [ row ];

        return [
            row,
            {
                key: `${key}/children`,
                from: `${mode}_list_template`,
                bindings: { '': { items: childItems(node, key) } },
                arrange: ({ root }) => root()?.setHeight(childListHeight(node)),
            },
        ];
    };

    const childItems = (node: ICatalogNode, key: string) => node.children.flatMap((child, index) => (child.visible ? nodeItems(child, child.depth, `${key}/${index}:${child.pageName}`, false) : []));

    // The selected tab's category (the first one without tabs), or the search's matches.
    const navigationItems = searchResult
        ? searchResult.nodes.flatMap(({ node, depth }, index) => nodeItems(node, depth, `search/${index}:${node.pageName}`, true))
        : (activeNodes[0] ? childItems(activeNodes[0], 'nodes') : []);

    const tabs = rootNode?.children.filter(x => x.visible) ?? [];

    const bindings: TemplateBindings = {
        '': {
            caption: t(isBusy ? 'generic.loading' : (isBuilder ? 'builder.catalog.title' : 'catalog.title')),
            color: isBuilder ? BUILDER_FRAME_COLOR : NORMAL_FRAME_COLOR,
        },

        ...(isBuilder && {
            'catalog.header.background.border': { color: BUILDER_HEADER_BORDER },
            'catalog.header.background.body': { color: BUILDER_HEADER_BODY },
        }),
        'catalog.header.image': { asset: catalogImageUrl.replace('%name%', headerImage) },
        'catalog.header.icon': { asset: catalogIconUrl.replace('%name%', headerIcon) },
        'catalog.mode.header': { visible: !isBuilder },
        'builder.mode.header': { visible: isBuilder },
        'catalog.header.title': { caption: activeNode?.localization ?? t((activePage?.mode === CatalogPage.MODE_SEARCH) ? 'catalog.search.header' : 'catalog.header') },
        'catalog.header.description': { caption: getCatalogPageText(activePage, CATALOG_HEADER_DESCRIPTION) ?? '' },
        'builder.header.title': { caption: t('builder.header.title', 'builder.header.title', { bcstatus: builderStatus }) },
        'builder.header.status.membership': { caption: t('builder.header.status.membership', 'builder.header.status.membership', { duration: builderStatusValue(builderDuration) }) },
        'builder.header.status.limit': { caption: t('builder.header.status.limit', 'builder.header.status.limit', { count: builderStatusValue(builderFurniCount.toString()), limit: builderStatusValue(builderFurniLimit.toString()) }) },

        'search.helper': { visible: !searchValue.length },
        'search.input': { caption: searchValue, onChange: setSearchValue },
        clear_search_button: { onPointerTap: () => searchValue.length && setSearchValue('') },
        'search.clear.icon': { asset: searchValue.length ? 'habbo-window-manager-com-icons_close' : 'habbo-window-manager-com-common_small_pen' },
        search_waiting_for_results_mask: { visible: isBusy },
        searchContainer: { visible: leftPaneVisible },
        navigationContainer: { visible: leftPaneVisible },

        navigationList: { items: navigationItems },

        ...(!nonTabbed && {
            tab_context: {
                items: tabs.map((node, index) => ({
                    key: `${index}:${node.pageName}`,
                    from: 'tab_button',
                    // Not Flash's: the tab's page, for a theme's item bindings (an icon per tab).
                    context: { pageId: node.pageId, pageName: node.pageName, icon: node.icon, iconUrl: catalogIconUrl.replace('%name%', node.icon.toString()), selected: activeNodes.includes(node) },
                    bindings: {
                        '': {
                            caption: node.localization.length ? node.localization : node.pageName,
                            selected: activeNodes.includes(node),
                            onPointerTap: () => activateNode(node),
                        },
                    },
                    // Every tab gets the strip's width over their count, as an integer.
                    arrange: ({ root }: TemplateWindows) => {
                        const tab = root();
                        const strip = tab?.parent;

                        if (tab && strip) tab.setWidth(Math.trunc(strip.width / Math.max(1, tabs.length)));
                    },
                })),
            },
        }),

        layoutContainer: { children: <CatalogLayoutContainer /> },
    };

    /**
     * The container is as wide as the page and right-aligned; the left pane shows only with room for
     * it. Not Flash's: in a pane a theme wrapped it in (`templateWrapperOf`), the theme placed the
     * pane, so the page starts at the pane's origin.
     */
    const arrange = ({ find }: TemplateWindows) => {
        const container = find('layoutContainer');

        if (!container?.parent || pageWidth === undefined) return;

        container.setWidth(pageWidth);
        container.setX(templateWrapperOf(container) ? 0 : container.parent.width - pageWidth - LAYOUT_CONTAINER_RIGHT_GAP);
    };

    // Not Flash's: what the page shows, for a theme's patches and bindings (`docs/template-patches.md`).
    const context = {
        layoutCode: activePage?.layoutCode ?? '',
        pageId: activePage?.pageId ?? -1,
        hasHeaderImage: getCatalogPageImage(activePage, CATALOG_HEADER_IMAGE) !== undefined,
        hasHeaderText: !!getCatalogPageText(activePage, CATALOG_HEADER_DESCRIPTION)?.length,
    };

    return (
        <TemplateWindow
            id={windowTemplateId}
            frame={frame}
            context={context}
            height={isBuilder ? windowTemplate.height + BUILDERS_CLUB_EXTRA_HEIGHT : undefined}
            bindings={bindings}
            arrange={arrange}
            parameters={searchParameters && { 'catalog.search.results': searchParameters }}
        />
    );
};
