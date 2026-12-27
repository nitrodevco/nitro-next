/**
 * The catalogue in the preview host's design window: the game's own `CatalogView` with a sample tab
 * and page per state, so a press names the parts its code builds inside the window
 * (`DesignPreviewView`). Nothing is sent: the store is filled as `onCatalogIndex` and
 * `onCatalogPage` would fill it. Not a Flash feature.
 */
import { CatalogTypeEnum, ICatalogNode } from '@nitrodevco/nitro-api';
import { useEffect } from 'react';

import { showCatalogPage } from '#base/commands';
import { CatalogContextProvider, getCatalogStore } from '#base/context/catalog';
import { fillSampleBadges } from '#base/preview/designSamples';
import { CATALOG_WINDOW, DESIGN_STATES } from '#base/preview/designStates';
import { usePreviewSample } from '#base/preview/usePreviewSample';
import { CatalogView } from '#base/views/catalog/CatalogView';

const node = (pageId: number, localization: string, depth: number, children: ICatalogNode[] = []): ICatalogNode => ({ depth, parent: undefined, visible: true, icon: 1, pageId, pageName: localization.toLowerCase().replace(/\s+/g, '_'), localization, offerIds: [], children });

/** The sample index: a tab per state with its page under it. */
const sampleIndex = () => {
    const tabs = (DESIGN_STATES[CATALOG_WINDOW] ?? []).map((state, index) => node(index + 1, state.name, 1, [ node(100 + index, state.name, 2) ]));
    const root = node(-1, 'root', 0, tabs);

    for (const tab of tabs) {
        tab.parent = root;
        tab.children.forEach(child => (child.parent = tab));
    }

    return root;
};

const showSamplePage = (state: string) => {
    const store = getCatalogStore(CatalogTypeEnum.Normal);
    const states = DESIGN_STATES[CATALOG_WINDOW] ?? [];
    const index = Math.max(0, states.findIndex(each => each.id === state));
    const layout = states[index]?.layout ?? 'default_3x3';
    const root = store.getState().rootNode ?? sampleIndex();
    const tab = root.children[index];
    const page = tab.children[0];

    const { setRootNode, setActiveNodes, setOpenNodes, setActivePageId, setIsBusy } = store.getState();

    setRootNode(root);
    setActiveNodes([ tab, page ]);
    setOpenNodes([ tab ]);
    setActivePageId(page.pageId);
    setIsBusy(false);
    showCatalogPage(store, page.pageId, layout, { imageDatas: [], textDatas: [] }, [], -1, false);
};

export const DesignCatalogView = ({ state }: { state: string }) => {
    // The badge display page lists the user's badges.
    usePreviewSample(fillSampleBadges);

    useEffect(() => {
        showSamplePage(state);
    }, [ state ]);

    return (
        <CatalogContextProvider catalogType={CatalogTypeEnum.Normal}>
            <CatalogView />
        </CatalogContextProvider>
    );
};
