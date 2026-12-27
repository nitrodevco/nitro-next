import { wiredStore } from './store/WiredStore';

/** Whether the WIRED menu is up with `tabId` as its active tab. */
export const isViewingWiredMenuTab = (tabId: string): boolean => {
    const { menuViewing, menuActiveTab } = wiredStore.getState();

    return menuViewing && (menuActiveTab === tabId);
};
