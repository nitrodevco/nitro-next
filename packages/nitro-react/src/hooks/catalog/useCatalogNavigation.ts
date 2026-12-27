/**
 * Catalogue navigation: which nodes are open, which page is loaded and how a link or a request finds
 * its page. A page link on an open catalogue forces the page to be rebuilt.
 */
import { CatalogRequestedPageUtilities, ICatalogNode } from '@nitrodevco/nitro-api';

import { catalogInvisiblePageVisited, loadCatalogPage } from '#base/commands';
import { getCatalogWindowName, isNonTabbedCatalog, useCatalogActions, useCatalogRootNode, useCatalogStore, useCatalogStoreApi, useCatalogType } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { isPrivateMarketplacePageId } from '#base/utils';

import { useWindowVisibility } from '../system';
import { useCatalogNodeActions } from './useCatalogNodeActions';

export const useCatalogNavigation = () => {
    const activeNodes = useCatalogStore(x => x.activeNodes);
    const openNodes = useCatalogStore(x => x.openNodes);
    const rootNode = useCatalogRootNode();
    const store = useCatalogStoreApi();
    const { setActiveNodes, setOpenNodes, setRequestedPage, setForceRefresh } = useCatalogActions();
    const { getNodeByPageId, getNodeByPageName, getNodesByOfferId } = useCatalogNodeActions();
    const catalogType = useCatalogType();
    const { isWindowVisible, show } = useWindowVisibility(getCatalogWindowName(catalogType));
    const { send } = useWebSocketContext();

    /**
     * From a tab, the way down to the first visible page that has a layout, through folders (page id
     * -1) if need be. A private marketplace page counts. Empty when there is none.
     */
    const getPathToNodeWithLayout = (node: ICatalogNode): ICatalogNode[] => {
        for (const child of node.children) {
            if (!child.visible) continue;

            if ((child.pageId > -1) || isPrivateMarketplacePageId(child.pageId)) return [ child ];

            if (child.children.length) {
                const path = getPathToNodeWithLayout(child);

                if (path.length) return [ child, ...path ];
            }
        }

        return [];
    };

    const activateNode = (targetNode: ICatalogNode, offerId: number = -1) => {
        // A tab opens the first page under it that has a layout, and its own page only when there is
        // none. A tab is a child of the index root, which is the node with no parent; the root's
        // name is the server's and is not relied on.
        if (targetNode.parent && !targetNode.parent.parent) {
            const path = getPathToNodeWithLayout(targetNode);

            if (path.length) targetNode = path[path.length - 1];
        }

        const nodes: ICatalogNode[] = [];

        let node: ICatalogNode | undefined = targetNode;

        /*
         * The walk up stops at the tab, the node whose parent is the index root, so `nodes[0]` is
         * always the tab whose children the list draws. Flash also stops at a parent named `root`,
         * which is left out: the name is whatever the server has, and where it is another the index
         * itself would go on the path and the list would draw every tab.
         */
        while (node && node.parent) {
            nodes.push(node);

            node = node.parent;
        }

        nodes.reverse();

        /*
         * Nodes on the old path but not the new one fold up, the new path unfolds, and clicking the
         * page already open toggles its folder. All store state, never a flag on the node: the tree
         * is shared data, and a view re-renders on the store, not on a mutation it cannot see.
         */
        const wasActive = activeNodes.includes(targetNode);
        const wasOpen = openNodes.includes(targetNode);
        const leftBehind = activeNodes.filter(n => !nodes.includes(n));
        const open = new Set(openNodes.filter(n => !leftBehind.includes(n)));

        for (const n of nodes) open.add(n);

        if (wasActive && wasOpen) open.delete(targetNode);

        setActiveNodes(nodes);
        setOpenNodes([ ...open ]);

        // A private marketplace page loads as one of the server's does.
        if ((targetNode.pageId > -1) || isPrivateMarketplacePageId(targetNode.pageId)) loadCatalogPage(send, store, targetNode.pageId, offerId);
    };

    /**
     * A node with children shows the way down to its first page with a layout (each node on it
     * activated, the page always), else its own page. A node without children is activated too: the
     * open tab and the header are store state here, not the tab bar's selection.
     */
    const showNodeContent = (node: ICatalogNode | undefined) => {
        if (!node || !node.visible) return;

        const path = node.children.length ? getPathToNodeWithLayout(node) : [];

        if (!path.length) {
            activateNode(node);

            return;
        }

        path.forEach((pathNode, index) => {
            if ((index === path.length - 1) || !activeNodes.includes(pathNode)) activateNode(pathNode);
        });
    };

    /**
     * Selects the node's tab, which shows its content, shows the content again and activates the
     * node. So a link into an open catalogue asks for the tab's first page twice between the two
     * requests of the page itself, as on the live Habbo.
     */
    const openNavigatorAtNode = (node: ICatalogNode) => {
        let category = node.parent;

        while (category?.parent?.parent) category = category.parent;

        if (category?.parent) showNodeContent(category);

        showNodeContent(category);
        activateNode(node);
    };

    const openPageById = (pageId: number, offerId: number = -1) => {
        if (!isWindowVisible) {
            setRequestedPage({ ...CatalogRequestedPageUtilities.getForPageId(pageId), ...((offerId > -1) ? { offerId } : {}) });

            show();
        } else {
            if (!rootNode) return;

            const node = getNodeByPageId(pageId, rootNode);

            if (!node) return;

            setForceRefresh();
            loadCatalogPage(send, store, node.pageId, offerId);
            openNavigatorAtNode(node);
        }
    };

    const getFirstNavigable = (node: ICatalogNode): ICatalogNode | undefined => {
        if (node.visible && (node !== rootNode)) return node;

        for (const child of node.children) {
            const found = getFirstNavigable(child);

            if (found) return found;
        }

        return undefined;
    };

    const loadFrontPage = () => {
        if (rootNode) showNodeContent(getFirstNavigable(rootNode));
    };

    /**
     * When an index comes in, the first tab is selected: the first visible root node, or in a
     * catalogue without tabs (the builders club) the first root node. The front page is loaded after
     * that as well, so as on the live Habbo the first opening of a login asks for it twice (the
     * builders club for its first page twice).
     */
    const showIndex = () => {
        if (!rootNode) return;

        showNodeContent(isNonTabbedCatalog(catalogType) ? rootNode.children[0] : rootNode.children.find(child => child.visible));
    };

    /**
     * A visible page opens; otherwise the front page does, and a page that exists but is hidden
     * raises `CATALOG_INVISIBLE_PAGE_VISITED` first.
     */
    const openPageByName = (pageName: string) => {
        if (!isWindowVisible) {
            setRequestedPage(CatalogRequestedPageUtilities.getForPageName(pageName));

            show();
        } else {
            if (!rootNode) return;

            const node = getNodeByPageName(pageName, rootNode);

            if (node && node.visible) {
                loadCatalogPage(send, store, node.pageId, -1);
                openNavigatorAtNode(node);

                return;
            }

            if (node) catalogInvisiblePageVisited();

            loadFrontPage();
        }
    };

    const openPageByOfferId = (offerId: number) => {
        if (!isWindowVisible) {
            setRequestedPage(CatalogRequestedPageUtilities.getForOfferId(offerId));

            show();
        } else {
            const nodes = getNodesByOfferId(offerId);

            if (!nodes.length) return;

            setForceRefresh();
            loadCatalogPage(send, store, nodes[0].pageId, offerId);
            openNavigatorAtNode(nodes[0]);
        }
    };

    return { activateNode, showIndex, loadFrontPage, openPageById, openPageByName, openPageByOfferId };
};
