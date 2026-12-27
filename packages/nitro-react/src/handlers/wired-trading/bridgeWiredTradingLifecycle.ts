/**
 * What the wired trading windows do when the room or the wired permissions change. Not a packet
 * listener, hence not a `*Handlers`.
 * - A room change closes the chest window (telling the server), the transaction and contract windows
 *   and the reward popups.
 * - A viewer who may no longer read the chest loses its window unless it is open to everyone.
 */
import { checkWiredChestAccess, closeWiredChest } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { onRoomLeft } from '#base/context/room';
import { getWiredHasReadPermission, wiredStore } from '#base/context/wired';
import { wiredTradingStore } from '#base/context/wired-trading';

export const bridgeWiredTradingLifecycle = ({ send }: WebSocketConnection) => {
    const unsubscribeRoom = onRoomLeft(() => {
        closeWiredChest(send);
        wiredTradingStore.getState().resetRoom();
    });

    const unsubscribePermissions = wiredStore.subscribe((state, previous) => {
        if ((state.wiredCanRead === previous.wiredCanRead) && (state.wiredCanModify === previous.wiredCanModify)) return;

        checkWiredChestAccess(send, getWiredHasReadPermission());
    });

    return () => {
        unsubscribeRoom();
        unsubscribePermissions();
    };
};
