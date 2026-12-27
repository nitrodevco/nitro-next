import { useWiredStore } from '../useWiredStore';
import { useWiredHasReadPermission } from './useWiredHasReadPermission';
import { useWiredMenuEnabled } from './useWiredMenuEnabled';

/** Whether the bottom bar shows the wired menu icon; only in a room. */
export const useWiredShowToolbarMenuButton = () => {
    const menuEnabled = useWiredMenuEnabled();
    const hasReadPermission = useWiredHasReadPermission();
    const wiredMenuButton = useWiredStore(x => x.wiredMenuButton);

    return menuEnabled && hasReadPermission && wiredMenuButton;
};
