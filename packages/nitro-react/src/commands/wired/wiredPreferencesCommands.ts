/**
 * The account's wired preferences: the setters that do more than keep a value. The UI style decides
 * which style the setup dialog opens in. The packet's place for the dropped wired whisper switch
 * always says it is off.
 */
import { WiredSetPreferencesComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { configBoolean } from '#base/context/system';
import { wiredStore } from '#base/context/wired';
import { WIRED_STYLE_DEFAULT, WIRED_STYLES, WiredStyleName } from '#base/wired';

import { closeWiredSetup } from './wiredCommands';

export const sendWiredPreferences = (send: Send) => {
    const { wiredMenuButton, wiredInspectButton, playTestMode, showAllNotifications, wiredUiStyle } = wiredStore.getState();

    send(new WiredSetPreferencesComposer({ wiredMenuButton, wiredInspectButton, playTestMode, showAllNotifications, wiredUIStyle: wiredUiStyle }));
};

/**
 * The preference only reaches the dialog while `wired.ui_picker_enabled` is on, an unknown style
 * name is ignored, and a change closes the dialog that is open and drops what the elements
 * remembered between edits.
 */
export const setWiredUiStyle = (wiredUiStyle: string) => {
    const state = wiredStore.getState();

    if (wiredUiStyle === state.wiredUiStyle) return;

    state.setWiredPreferences({ wiredUiStyle });

    if (!configBoolean('wired.ui_picker_enabled')) return;

    const styleName = (wiredUiStyle === '') ? WIRED_STYLE_DEFAULT : wiredUiStyle;

    if ((styleName === state.preferredWiredStyle) || !WIRED_STYLES[styleName as WiredStyleName]) return;

    closeWiredSetup();
    state.clearWiredElementMemory();

    state.setPreferredWiredStyle(styleName);
};
