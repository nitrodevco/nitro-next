/**
 * Web pages the client opens - `HabboWebTools`' page links, through build 128's
 * `navigateToURL` (`_unmatched/navigateToURL.js`), which opens a page only for an http or https
 * URL with no user name or password, resolved against the page around the client
 * (`resolveWebPageUrl`, its `_je`). Anything else opens nothing: a `javascript:` or `data:` link
 * from a hotel's texts, an `event:` client link handed to the wrong opener, or a blank one.
 *
 * Build 128's `navigateToURL` hands the page to its desktop host's `__flashNavigateToURL` when
 * there is one; the port is a page, with no such host.
 */

/**
 * Build 128's `_je(url, base)`: `url` resolved against `base`, kept when it is an http or https
 * URL with no user name or password; a blank url, one that does not parse or one of another scheme
 * is none.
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

/** `navigateToURL`'s base: the document's `baseURI`, which is its location unless a `<base>` names another. */
const resolveOnPage = (url: string): URL | undefined => resolveWebPageUrl(url, window.document.baseURI);

/**
 * `HabboWebTools.openWebPageAndMinimizeClient`: a web page in a new browser tab, the client left as
 * it is (a browser tab cannot minimise its window). A url `resolveWebPageUrl` refuses opens nothing.
 */
export const openWebPage = (url: string) => {
    const page = resolveOnPage(url);

    if (page) window.open(page.href, '_blank', 'noopener');
};

/**
 * `HabboWebTools.navigateToURL(url, "habboMain")` / `openWebPage(url, "habboMain")`: a page in the
 * hotel's own `habboMain` window, which every such link reuses. The page gets no handle back on the
 * client (`opener` cleared - `noopener` would cost the named window's reuse in some browsers). A url
 * `resolveWebPageUrl` refuses opens nothing.
 */
export const openHabboMainPage = (url: string) => {
    const page = resolveOnPage(url);

    if (!page) return;

    const opened = window.open(page.href, 'habboMain');

    if (opened) opened.opener = null;
};
