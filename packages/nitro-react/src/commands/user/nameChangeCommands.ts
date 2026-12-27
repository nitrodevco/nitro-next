/**
 * The own avatar menu's name change (`NameChangeController`). The window is `name_change`, and the
 * server's check and change answers reach it here. The "name changed" notice is not from here; it
 * comes with every name change.
 */
import { ChangeUserNameInRoomComposer, CheckUserNameComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { systemStore } from '#base/context/system';

/** Shared by both results. */
const RESULT_OK = 0;

/** A server answer to the window's check or change. */
export interface NameChangeResult {
    kind: 'check' | 'change';
    resultCode: number;
    name: string;
    suggestions: string[];
}

type NameChangeListener = (result: NameChangeResult) => void;

const listeners = new Set<NameChangeListener>();

/** The open window hears the answers; returns the unsubscribe. */
export const listenNameChangeResults = (listener: NameChangeListener) => {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
};

/** Shows the window on its first page. */
export const startNameChange = () => systemStore.getState().showWindow('name_change', {});

/** Asks whether the name is free. */
export const checkNameChangeName = (send: Send, name: string) => send(new CheckUserNameComposer({ name }));

/** Sends the confirmed name as the new one. */
export const changeName = (send: Send, name: string) => send(new ChangeUserNameInRoomComposer({ name }));

const answer = (kind: NameChangeResult['kind'], resultCode: number, name: string, suggestions: string[]) => {
    for (const listener of listeners) listener({ kind, resultCode, name, suggestions });
};

/** Only while the window is up. */
export const onNameChangeChecked = (resultCode: number, name: string, suggestions: string[]) => answer('check', resultCode, name, suggestions);

/** Closes the window on success, else shows the reason in it. */
export const onNameChangeChanged = (resultCode: number, name: string, suggestions: string[]) => {
    if (resultCode === RESULT_OK) {
        systemStore.getState().hideWindow('name_change');

        return;
    }

    answer('change', resultCode, name, suggestions);
};
