/**
 * What the client's diagnostics say about it, shared by bug report capture, error reports,
 * tracking's client info and the startup log. The page is never given with its query, which carries
 * the SSO ticket.
 */
/** The build's name, replaced at build time (vite.config.ts `buildId`); undefined outside Vite. */
declare const __NITRO_BUILD__: string | undefined;

/** The build's own name (`NITRO_BUILD`, the commit), or `dev`. */
export const clientBuild = (): string => ((typeof __NITRO_BUILD__ === 'string') ? __NITRO_BUILD__ : 'dev');

export const clientPage = (): string => `${window.location.origin}${window.location.pathname}`;

/** In CSS pixels. */
export const clientViewport = () => ({ width: window.innerWidth, height: window.innerHeight, pixelRatio: window.devicePixelRatio });

/** Whole milliseconds since the page started. */
export const clientUptimeMs = (): number => Math.round(performance.now());

/** With the error's stack when `withStack`. */
export const describeDiagnosticValue = (value: unknown, withStack: boolean = false): string => {
    if (value instanceof Error) return `${value.name}: ${value.message}${(withStack && value.stack) ? `\n${value.stack}` : ''}`;
    if (typeof value === 'string') return value;

    try {
        return JSON.stringify(value) ?? String(value);
    } catch {
        return String(value);
    }
};
