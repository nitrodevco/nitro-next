/**
 * The inventory in the preview host's design window: the game's own `InventoryView` with sample
 * badges and furni on the state's tab, so a press names its grid items (`DesignPreviewView`). Not a
 * Flash feature.
 */
import { useEffect } from 'react';

import { useWindowActions } from '#base/context/system';
import { fillSampleInventory } from '#base/preview/designSamples';
import { designState, INVENTORY_WINDOW } from '#base/preview/designStates';
import { usePreviewSample } from '#base/preview/usePreviewSample';
import { InventoryView } from '#base/views/inventory/InventoryView';

export const DesignInventoryView = ({ state }: { state: string }) => {
    const { showWindow } = useWindowActions();

    usePreviewSample(fillSampleInventory);

    useEffect(() => {
        const tab = designState(INVENTORY_WINDOW, state)?.tab ?? 'furni';

        showWindow('inventory', { tab: tab as 'furni' });
    }, [ state ]);

    return <InventoryView />;
};
