/**
 * How Flash fills a text's parameters; the system store's `getLocalizationValue` runs its text
 * through this.
 *
 * - `%name%` is replaced everywhere, case-insensitively.
 * - A plural form `%{name|zero|one|many}` picks by the value as an AS3 `int`, and then every `%%` in
 *   the text is the value. Flash looks for the form in the lower-cased text with the name as given,
 *   so a name with a capital never picks one.
 * - `%%%sub%%%` is the text `<key>.<sub>`, else the sub name, the last one first, each replacing the
 *   first occurrence of its own spelling.
 *
 * Replacements are AS3's `String.replace` with a string, so `$&` or `$1` in a value is read as a
 * pattern. Parameters apply in the order given.
 *
 * Flash keeps registered parameters as state; here they are passed with each call, and a text asked
 * for without them is raw.
 */

const PARAMETER_ID = '%';

/** `/%%%([A-Za-z0-9_])+%%%/g`. */
const SUB_KEY_PATTERN = /%%%([A-Za-z0-9_])+%%%/g;

/** Flash builds it unescaped, from names that need none. */
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Fills `raw`, the text of `key`, with `parameters`, and each `%%%sub%%%` with `getLocalization(key
 * + '.' + sub, sub)`.
 */
export const fillLocalizationParameters = (raw: string, key: string, parameters: Record<string, string> | undefined, getLocalization: (key: string, defaultValue: string) => string): string => {
    let text = raw;

    if (parameters) {
        for (const [ name, value ] of Object.entries(parameters)) {
            const escaped = escapeRegExp(name);

            text = text.replace(new RegExp(`${PARAMETER_ID}${escaped}${PARAMETER_ID}`, 'gim'), value);

            if (text.toLowerCase().indexOf(`${PARAMETER_ID}{${name}`) < 0) continue;

            // The value as an AS3 `int`: 0 for text that is no number.
            const amount = Number(value) | 0;
            const form = (amount === 0) ? 1 : ((amount === 1) ? 2 : 3);

            text = text.replace(new RegExp(`${PARAMETER_ID}\\{${escaped}\\|([^|]*)\\|([^|]*)\\|([^}]*)\\}`, 'gim'), `$${form}`);
            text = text.replace(new RegExp(`${PARAMETER_ID}${PARAMETER_ID}`, 'gim'), value);
        }
    }

    const subKeys = text.match(SUB_KEY_PATTERN);

    if (subKeys) {
        for (let index = subKeys.length - 1; index >= 0; index--) {
            const sub = subKeys[index].substring(3, subKeys[index].length - 3);

            text = text.replace(subKeys[index], getLocalization(`${key}.${sub}`, sub));
        }
    }

    return text;
};
