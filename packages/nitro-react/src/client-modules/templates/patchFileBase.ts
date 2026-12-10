/**
 * Where a patch file's relative assets are read from (`docs/template-patches.md`): the `base` the file
 * names, read against the file's own address - Turbo serves its plugins' files at
 * `/gamedata/plugins/<key>/patches/<hash>` naming `../`, `/gamedata/plugins/<key>/`, where it serves
 * the plugin's `wwwroot/src/` - else beside the file. The file's address is read against `page`, as
 * `fetch` reads it.
 */
export const patchFileBase = (file: { base?: unknown }, url: string, page: string): string => {
    const at = new URL(url, page).href;

    return ((typeof file.base === 'string') && file.base.length) ? new URL(file.base, at).href : at;
};
