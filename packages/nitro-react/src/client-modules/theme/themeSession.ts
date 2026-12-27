/**
 * Not in Flash. The theme this player draws the hotel with (Turbo's `docs/plugin-data.md`, "Who gets
 * which theme").
 * - While the hotel has a theme in development or ones players may choose, its variables name
 *   `theme.session.url`. Before connecting, the client asks there with the login ticket for the
 *   player's merged variables and reads them in place of the loaded ones, so the first frame is
 *   already their theme.
 * - The answer also lists the themes the player may choose. A choice is sent as
 *   `turbo.theme.choose`, and live reload draws the new look. The page is not reloaded, since the
 *   login used up its ticket (a reusable one aside).
 */
import { NitroLogger } from '@nitrodevco/nitro-api';
import { useSyncExternalStore } from 'react';

import { sendPluginMessage, subscribePluginMessage } from '#base/client-modules/pluginMessages';

export const THEME_SESSION_URL_KEY = 'theme.session.url';

/** The query key of staff's "Preview as" link, for one load. */
export const THEME_PREVIEW_PARAM = 'theme';

const OWNER = 'theme';

export interface ThemeChoice {
    key: string;
    name: string;
}

export interface ThemeSession {
    /** Empty for the hotel's default. */
    theme: string;
    choices: ThemeChoice[];
    /** The player's own choice; empty for the hotel's default. */
    chosen: string;
}

interface ThemeAnswer extends ThemeSession {
    variables: Record<string, string> | null;
}

let session: ThemeSession | undefined;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
};

const getSession = () => session;

/** Undefined when the hotel has no theme to choose. */
export const useThemeSession = () => useSyncExternalStore(subscribe, getSession);

/** The server keeps a value as JSON text. */
const valueOf = (json: string): unknown => {
    try {
        return JSON.parse(json);
    } catch {
        return json;
    }
};

/**
 * Returns the variables to read in place of the loaded ones, or none: no address, no ticket, the
 * default theme, or a host not answering (then the hotel's look is drawn).
 */
export const loadThemeSession = async (url: unknown, query: URLSearchParams): Promise<Record<string, unknown>> => {
    const ticket = query.get('sso');

    if ((typeof url !== 'string') || !url.length || !ticket) return {};

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ticket, theme: query.get(THEME_PREVIEW_PARAM) ?? undefined }),
        });

        if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);

        const answer = await response.json() as ThemeAnswer;

        session = { theme: answer.theme ?? '', choices: answer.choices ?? [], chosen: answer.chosen ?? '' };
        listeners.forEach(listener => listener());

        return Object.fromEntries(Object.entries(answer.variables ?? {}).map(([ key, value ]) => [ key, valueOf(value) ]));
    } catch (error) {
        NitroLogger.warn('Theme', `The theme could not be asked for at ${url}: the hotel's look is drawn.`, error);

        return {};
    }
};

/** Live reload (`themeLive.ts`) has drawn another theme. */
export const noteThemeDrawn = (theme: string) => {
    if (!session || (session.theme === theme)) return;

    session = { ...session, theme };
    listeners.forEach(listener => listener());
};

/** Empty is the hotel's default. `done` hears whether it was kept, and why not. */
export const chooseTheme = (key: string, done: (ok: boolean, message: string) => void) => {
    const stop = subscribePluginMessage(OWNER, 'turbo.theme.chosen', (data) => {
        if (data.key !== key) return;

        stop();

        if (data.ok && session) {
            session = { ...session, chosen: key };
            listeners.forEach(listener => listener());
        }

        done(!!data.ok, typeof data.message === 'string' ? data.message : '');
    });

    sendPluginMessage(OWNER, 'turbo.theme.choose', { key });
};
