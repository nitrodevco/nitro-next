/**
 * The base a patch file's relative assets are read from (`docs/template-patches.md`): the file's
 * `base` read against its own address, else beside the file. Turbo serves plugin files at
 * `/gamedata/plugins/<key>/patches/<hash>` naming `../`, which is where it serves `wwwroot/src/`.
 * The file's address is read against `page`, as `fetch` reads it.
 */
export const patchFileBase = (file: { base?: unknown }, url: string, page: string): string => {
    const at = new URL(url, page).href;

    return ((typeof file.base === 'string') && file.base.length) ? new URL(file.base, at).href : at;
};
