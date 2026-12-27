/**
 * Packs the client's fonts, the only assets it ships, into `.nitro` bundles for `AssetManager`.
 *
 * Not built here: any bitmap. Each comes with its Flash library's own bundle
 * (`asset.bundles.templates`), which turbo-admin builds.
 *
 * Re-run after changing anything under `public/assets/**`:
 *
 *   yarn workspace @nitrodevco/nitro-react build-asset-bundles
 */
import JSZip from 'jszip';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = join(__dirname, '../public');
const ASSETS_DIR = join(PUBLIC_DIR, 'assets');
const OUT_DIR = join(ASSETS_DIR, 'bundles');

interface BundleDefinition {
    /** The archive's name (`<name>.nitro`) and its collection's name in the `AssetManager`. */
    name: string;
    /** Files copied in verbatim, by entry name -> path under `public/assets`. */
    files: Record<string, string>;
}

const fontFiles = (folder: string, pattern: RegExp): Record<string, string> => Object.fromEntries(readdirSync(join(ASSETS_DIR, folder))
    .filter(file => pattern.test(file))
    .sort()
    .map(file => [ file, `${folder}/${file}` ]));

export const ASSET_BUNDLES: BundleDefinition[] = [
    // Two bundles, as only the captures are needed before anything renders. The `.ttf` faces, for a
    // text the captures cannot draw, load in the background after boot (`flashFonts.ts`).
    { name: 'fonts', files: fontFiles('fonts', /\.air51\.json$/) },
    { name: 'font-faces', files: fontFiles('fonts', /\.ttf$/) },

    // The rest of the same captures (Cyrillic, Greek, Latin Extended-B and beyond), which
    // `flashFonts.ts` adds when the renderer first meets a glyph the base captures lack.
    { name: 'fonts-extended', files: fontFiles('fonts-extended', /\.air51\.json$/) },
];

interface BundleReport {
    name: string;
    /** The files under `public/assets` it holds: the dist build deletes these, so none ships twice. */
    absorbed: string[];
    /**
     * A digest of those files' bytes, under their paths. `scripts/drift/asset_bundles.py` re-derives
     * it, as nothing at run time notices a bundle older than its files.
     */
    sources: string;
    bytes: number;
}

const digestOf = (paths: string[]): string => {
    const hash = createHash('sha256');

    for (const path of [ ...paths ].sort()) {
        hash.update(path);
        hash.update(createHash('sha256').update(readFileSync(join(ASSETS_DIR, path))).digest());
    }

    return hash.digest('hex').slice(0, 16);
};

const buildBundle = async ({ name, files }: BundleDefinition): Promise<BundleReport> => {
    const zip = new JSZip();
    // A fixed timestamp keeps the archive byte-stable between runs, so a rebuild that changed
    // nothing shows up as no diff.
    const options = { date: new Date(0) };
    const absorbed = Object.values(files).sort();

    // The asset data every `.nitro` carries.
    zip.file(`${name}.json`, JSON.stringify({ type: name, assets: [] }), options);

    for (const [ entry, path ] of Object.entries(files)) zip.file(entry, readFileSync(join(ASSETS_DIR, path)), options);

    const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 9 } });

    mkdirSync(OUT_DIR, { recursive: true });
    writeFileSync(join(OUT_DIR, `${name}.nitro`), buffer);

    return { name, absorbed, sources: digestOf(absorbed), bytes: buffer.length };
};

const only = process.argv.slice(2).filter(argument => !argument.startsWith('-'));
const definitions = only.length ? ASSET_BUNDLES.filter(definition => only.includes(definition.name)) : ASSET_BUNDLES;

if (!definitions.length) throw new Error(`No bundle matches ${only.join(', ')} - known: ${ASSET_BUNDLES.map(definition => definition.name).join(', ')}`);

const reports: BundleReport[] = [];

for (const definition of definitions) reports.push(await buildBundle(definition));

// The output folder is this script's, but only for what it has written: a full run drops the
// archives the previous manifest lists and this one no longer builds, so renaming or removing a
// bundle does not leave the old file behind to be served and puzzled over. A `.nitro` no previous
// manifest names - something dropped in here by hand - is left alone.
if (!only.length) {
    const manifestPath = join(OUT_DIR, 'bundles.json');
    const built = new Set(reports.map(report => report.name));

    if (existsSync(manifestPath)) {
        const previous = JSON.parse(readFileSync(manifestPath, 'utf8')) as { bundles: { name: string }[] };

        for (const { name } of previous.bundles) {
            if (built.has(name)) continue;

            const stale = join(OUT_DIR, `${name}.nitro`);

            if (!existsSync(stale)) continue;

            rmSync(stale);
            console.log(`removed ${name}.nitro - no longer a bundle`);
        }
    }

    writeFileSync(manifestPath, JSON.stringify({
        bundles: reports.map(report => ({
            name: report.name,
            absorbed: report.absorbed,
            sources: report.sources,
        })),
    }, null, 2));
}

for (const report of reports) {
    const size = `${(report.bytes / 1024).toFixed(0).padStart(5)} KiB`;

    console.log(`${report.name.padEnd(14)} ${String(report.absorbed.length).padStart(4)} files  ${size}`);
}
