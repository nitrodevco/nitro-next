/**
 * The account's wired preferences: the setters that do more than keep a value. The UI style decides
 * which style the setup dialog opens in. The packet's place for the dropped wired whisper switch
 * always says it is off.
 */
import { WiredSetPreferencesComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { wiredStore } from '#base/context/wired';
import { knownWiredStyleName } from '#base/wired';

import { closeWiredSetup } from './wiredCommands';

export const sendWiredPreferences = (send: Send) => {
    const { wiredMenuButton, wiredInspectButton, playTestMode, showAllNotifications, wiredUiStyle } = wiredStore.getState();

    send(new WiredSetPreferencesComposer({ wiredMenuButton, wiredInspectButton, playTestMode, showAllNotifications, wiredUIStyle: wiredUiStyle }));
};

/**
 * A style that is not offered is the default, `''`. A change closes the dialog that is open and drops
 * what the elements remembered between edits.
 */
export const setWiredUiStyle = (name: string) => {
    const state = wiredStore.getState();
    const wiredUiStyle = knownWiredStyleName(name);

    if (wiredUiStyle === state.wiredUiStyle) return;

    closeWiredSetup();
    state.clearWiredElementMemory();
    state.setWiredPreferences({ wiredUiStyle });
};
