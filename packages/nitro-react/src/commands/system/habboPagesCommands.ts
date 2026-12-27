/**
 * The habbo pages (`HabboPagesViewer`, `habbopages/<page>`): what a window header's help button, the
 * chat bar's help and the club centre's info links open. A page is a text file under
 * `habbopages.url`: its first line the window's caption, the rest the HTML of the content, drawn in
 * the viewer's style sheet.
 */
import { NitroLogger } from '@nitrodevco/nitro-api';

import { configString, systemStore } from '#base/context/system';

const LINE_BREAK = /\n\r|\n|\r/gm;

/**
 * The first line is the caption; the others, joined with nothing between them, are the page's HTML.
 * This is inferred: the decompiled Flash lost the arguments of the call that shows them.
 */
export const parseHabboPage = (content: string): { caption: string; html: string } => {
    const lines = content.split(LINE_BREAK);
    const caption = lines.shift() ?? '';

    return { caption, html: lines.join('') };
};

/** So the window shows the page of the last download to arrive and scrolls back to its top. */
let downloads = 0;

/**
 * Downloads the page afresh, never from a cache, and shows the window with it once it is in. A
 * failed download only logs, and the window stays as it was.
 */
export const openHabboPage = (page: string) => {
    const url = configString('habbopages.url') + page;

    void fetch(url, { cache: 'no-store' })
        .then(async (response) => {
            if (!response.ok) throw new Error(String(response.status));

            const { caption, html } = parseHabboPage(await response.text());

            systemStore.getState().showWindow('habbo_pages', { caption, html, download: ++downloads });
        })
        .catch((error: unknown) => NitroLogger.warn(`habbopages download error ${(error instanceof Error) ? error.message : 0}`));
};
