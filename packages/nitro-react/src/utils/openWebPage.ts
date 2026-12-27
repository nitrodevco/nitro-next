/**
 * Web pages the client opens (`HabboWebTools`). Only an http or https URL with no user name or
 * password opens a page, resolved against the page around the client, as in Habbo's JavaScript
 * client. Anything else opens nothing: a `javascript:` or `data:` link from a hotel's texts, an
 * `event:` client link handed to the wrong opener, or a blank one.
 *
 * Habbo's JavaScript client hands the page to its desktop host when there is one; this port is a
 * page, with no such host.
 */

/**
 * `url` resolved against `base`, or `undefined` when it is blank, does not parse, or is not an http
 * or https URL without a user name and password.
 */
export const resolveWebPageUrl = (url: string, base: string): URL | undefined => {
    if (!url.trim()) return undefined;

    try {
        const page = new URL(url, base);

        return (((page.protocol === 'https:') || (page.protocol === 'http:')) && !page.username && !page.password) ? page : undefined;
    } catch {
        return undefined;
    }
};

/** The base is the document's `baseURI`, which is its location unless a `<base>` names another. */
const resolveOnPage = (url: string): URL | undefined => resolveWebPageUrl(url, window.document.baseURI);

/**
 * Opens a web page in a new browser tab. The client is left as it is, since a browser tab cannot
 * minimise its window. A url `resolveWebPageUrl` refuses opens nothing.
 */
export const openWebPage = (url: string) => {
    const page = resolveOnPage(url);

    if (page) window.open(page.href, '_blank', 'noopener');
};

/**
 * Opens a page in the hotel's own `habboMain` window, which every such link reuses. The page gets no
 * handle back on the client: `opener` is cleared, as `noopener` would cost the named window's reuse
 * in some browsers. A url `resolveWebPageUrl` refuses opens nothing.
 */
export const openHabboMainPage = (url: string) => {
    const page = resolveOnPage(url);

    if (!page) return;

    const opened = window.open(page.href, 'habboMain');

    if (opened) opened.opener = null;
};
