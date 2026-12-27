/**
 * The wired menu's packets, including its tabs', the room log's and variable management's.
 *
 * The view is disposed when the room goes and when the read permission is taken away. The
 * permissions and account preferences are stored by `registerWiredPermissionsHandlers`; this only
 * reacts to them.
 *
 * The reference server (turbo-cloud) sends the settings, stats, error logs, variables for an object
 * and variable holders. It never sends `WiredMenuError`, the room logs, the transaction logs or
 * anything of the variable management windows.
 */
import { WiredAllVariableHoldersMessage, WiredErrorLogsMessage, WiredMenuErrorMessage, WiredPermissionsEventMessage, WiredRoomLogsMessage, WiredRoomSettingsMessage, WiredRoomStatsMessage, WiredSetUserPermanentVariableResultMessage, WiredTransactionLogListMessage, WiredUserPermanentVariablesMessage, WiredUserVariablesListMessage, WiredVariablesForObjectMessage, YouAreControllerMessage } from '@nitrodevco/nitro-packets';

import { disposeWiredMenu, onWiredAllVariableHolders, onWiredChestsTransactionLogs, onWiredInspectionMenuError, onWiredMenuError, onWiredRoomLogs, onWiredSetUserPermanentVariableResult, onWiredUserPermanentVariables, onWiredVariableOwnersPage, onWiredVariablesForObject, onWiredYouAreController } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';
import { onRoomLeft } from '#base/context/room';
import { wiredStore } from '#base/context/wired';

import { on, subscribeAll } from '../packetSubscriptions';

export const registerWiredMenuHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const { patchWiredMenu } = wiredStore.getState();

    // The view goes with the room. The room lifecycle bridge resets the state.
    const unsubscribeRoom = onRoomLeft(disposeWiredMenu);

    const unsubscribePackets = subscribeAll(subscribe, [
        // Without the read permission the view is disposed.
        on(WiredPermissionsEventMessage, (data) => {
            if (!data.canRead) disposeWiredMenu();
        }),

        on(YouAreControllerMessage, () => onWiredYouAreController()),

        on(WiredMenuErrorMessage, (data) => {
            onWiredMenuError(data.errorCode);
            onWiredInspectionMenuError(data.errorCode);
        }),

        on(WiredRoomSettingsMessage, data => patchWiredMenu({ settingsModifyMask: data.modifyPermissionMask, settingsReadMask: data.readPermissionMask, settingsTimezone: data.timezone })),

        on(WiredRoomStatsMessage, data => patchWiredMenu({ monitorStats: data.roomStats })),

        on(WiredErrorLogsMessage, data => patchWiredMenu({ monitorErrors: data.errors })),

        on(WiredVariablesForObjectMessage, data => onWiredVariablesForObject(send, data.data)),

        on(WiredAllVariableHoldersMessage, data => onWiredAllVariableHolders(data.variableInfoAndHolders)),

        on(WiredTransactionLogListMessage, data => onWiredChestsTransactionLogs(data.logs)),

        on(WiredRoomLogsMessage, data => onWiredRoomLogs(data.page)),

        on(WiredUserVariablesListMessage, data => onWiredVariableOwnersPage(send, data.page)),

        on(WiredUserPermanentVariablesMessage, data => onWiredUserPermanentVariables(send, data.list)),

        on(WiredSetUserPermanentVariableResultMessage, data => onWiredSetUserPermanentVariableResult(data.success)),
    ]);

    return () => {
        unsubscribeRoom();
        unsubscribePackets();
    };
};
