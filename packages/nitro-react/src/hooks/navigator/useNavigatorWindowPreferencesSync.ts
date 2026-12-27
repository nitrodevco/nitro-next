import { useEffect } from 'react';

import { keepNavigatorWindowInsideScreen, syncNavigatorWindowPreferences } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';

/** In milliseconds. */
const UPDATE_INTERVAL_MS = 1000;

/**
 * Syncs the window preferences and keeps the window inside the screen, whether it is up or not. As
 * in Flash this goes on while the window is hidden, so a move made just before closing still reaches
 * the server. Nothing is sent before the window has been created once.
 */
export const useNavigatorWindowPreferencesSync = () => {
    const { send } = useWebSocketContext();

    useEffect(() => {
        const timer = setInterval(() => {
            syncNavigatorWindowPreferences(send);
            keepNavigatorWindowInsideScreen();
        }, UPDATE_INTERVAL_MS);

        return () => clearInterval(timer);
    }, [ send ]);
};
