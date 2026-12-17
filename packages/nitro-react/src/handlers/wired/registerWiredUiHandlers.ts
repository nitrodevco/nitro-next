/**
 * The windows the room's wired open for the user, and the editor of a furni that has one - the messages
 * build 140's `UnknownClass_875458` listens to. The room's environment brings up the safety warning by
 * itself when it says to (`showSafetyWarning`).
 */
import { WiredEnvironmentMessage, WiredUiEditorMessage, WiredUiEditorOpenMessage, WiredUiHideMessage, WiredUiInputResultMessage, WiredUiSaveResultMessage, WiredUiShowMessage } from '@nitrodevco/nitro-packets';

import { hideWiredUi, onWiredUiSaveResult, openWiredUiEditor, requestWiredUiEditor, settleWiredUiRequest, showWiredUi, showWiredUiSafetyWarning } from '#base/commands';
import { WebSocketConnection } from '#base/context/communication';

import { on, subscribeAll } from '../packetSubscriptions';

/** `UnknownClass_ca8229.ACCEPTED`. */
const INPUT_ACCEPTED = 0;

export const registerWiredUiHandlers = ({ subscribe, send }: WebSocketConnection) => subscribeAll(subscribe, [
    on(WiredEnvironmentMessage, (data) => {
        if (data.showSafetyWarning) showWiredUiSafetyWarning();
    }),

    on(WiredUiEditorOpenMessage, data => requestWiredUiEditor(send, data.furniId)),
    on(WiredUiEditorMessage, data => openWiredUiEditor(data.ui)),
    on(WiredUiSaveResultMessage, data => onWiredUiSaveResult(data.furniId, data.errorCode)),
    on(WiredUiShowMessage, data => showWiredUi(data.ui)),
    on(WiredUiHideMessage, data => hideWiredUi(data.furniId)),
    on(WiredUiInputResultMessage, data => settleWiredUiRequest(data.furniId, data.requestId, data.result === INPUT_ACCEPTED)),
]);
