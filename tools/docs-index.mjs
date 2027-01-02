/**
 * Turbo's docs site has these guides as pages of its own: its index (turbo-cloud's
 * `docs/documentation.md`) links to them by their GitHub address, and it does not build while an
 * entry has no page. So a guide or heading it names is renamed or deleted in Turbo's index first.
 *
 *   node tools/docs-index.mjs                           reads the index of Turbo's main branch
 *   node tools/docs-index.mjs <turbo-cloud checkout>    (or TURBO_ROOT=<checkout>)
 *
 * Prints `ok` or one `DRIFT` line per entry, and exits 1 when it found anything, 2 when it could not
 * read the index.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const INDEX = 'docs/documentation.md';
const INDEX_URL = `https://raw.githubusercontent.com/nitrodevco/turbo-cloud/main/${INDEX}`;
const GUIDE_LINK = /\]\(https:\/\/github\.com\/nitrodevco\/nitro-next\/blob\/main\/([^)#\s]+)(?:#([^)\s]+))?\)/g;
const ATTEMPTS = 3;

/** A page's headings as GitHub names their anchors, which Turbo's site does too (`githubSlug`). */
const anchorsOf = (markdown) => {
    const anchors = new Set();
    const counts = new Map();

    for (const [ , heading ] of markdown.replace(/^( *)```[\s\S]*?^\1```/gm, '').matchAll(/^#{1,6} +(.+?)\s*$/gm)) {
        const slug = heading.replace(/`/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '').replace(/ /g, '-');
        const count = counts.get(slug) ?? 0;

        counts.set(slug, count + 1);
        anchors.add(count ? `${slug}-${count}` : slug);
    }

    return anchors;
};

/** The index's links to guides here, and what is wrong with them; `read` gives a file's text, or undefined. */
export const checkDocsIndex = (index, read) => {
    const links = [ ...index.matchAll(GUIDE_LINK) ];
    const problems = links.flatMap(([ , page, anchor ]) => {
        const markdown = read(page);

        if (markdown === undefined) return [ `${page} is not here` ];

        return (anchor && !anchorsOf(markdown).has(anchor)) ? [ `${page} has no heading #${anchor}` ] : [];
    });

    // None at all means the links changed shape, and this would pass whatever happened to the guides.
    if (!links.length) problems.push('no link to a guide of this repository found');

    return { links: links.length, problems };
};

const readIndex = async (turbo) => {
    if (turbo) return readFileSync(join(turbo, INDEX), 'utf8');

    for (let attempt = 1; ; attempt++) {
        try {
            const response = await fetch(INDEX_URL, { signal: AbortSignal.timeout(15_000) });

            if (!response.ok) throw new Error(`${INDEX_URL}: ${response.status}`);

            return await response.text();
        } catch (error) {
            if (attempt === ATTEMPTS) throw error;
        }
    }
};

const main = async () => {
    const index = await readIndex(process.argv[2] ?? process.env.TURBO_ROOT);
    const { links, problems } = checkDocsIndex(index, (page) => {
        const file = join(ROOT, page);

        return existsSync(file) ? readFileSync(file, 'utf8') : undefined;
    });

    if (!problems.length) {
        console.log(`ok     Turbo's docs index (${links} links to guides)`);
        return;
    }

    for (const problem of problems) console.log(`DRIFT  Turbo's docs index: ${problem}`);

    console.log(`Change the entry in turbo-cloud's ${INDEX} first: its docs site does not build without the page.`);
    process.exitCode = 1;
};

if (process.argv[1] && (import.meta.url === pathToFileURL(process.argv[1]).href)) {
    main().catch((error) => {
        console.error(error);
        process.exitCode = 2;
    });
}
