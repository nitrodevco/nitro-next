/**
 * How a localization file becomes key/value pairs, for both shapes the client can be served:
 *
 * - Flash's `external_texts`, one `key=value` per line: `#` starts a comment, the key is before the
 *   FIRST `=` and the value after it (which may contain `=`), both trimmed;
 * - the converted JSON map of the same file.
 *
 * Literal `\n` escapes become line breaks at load time, and a line without a key is skipped.
 *
 * Unlike Flash, empty values (~1700, such as `badge_desc_*`) are kept, so a caller that passes a
 * default for one gets `""` rather than the default.
 */
const LINE_SEPARATOR = /\n\r+|\n+|\r+/gm;
const ESCAPED_NEWLINE = /\\n/gm;

/**
 * Trimmed as Flash trims, with `\n` escapes resolved. The escape pass runs only on values that have
 * one, as the per-line regex passes were most of the parse time over ~54k lines.
 */
export const normalizeLocalizationValue = (value: string): string => {
    const trimmed = value.trim();

    return trimmed.includes('\\n') ? trimmed.replace(ESCAPED_NEWLINE, '\n') : trimmed;
};

export const parseLocalizationText = (text: string): Record<string, string> => {
    const data: Record<string, string> = {};

    for (const line of text.split(LINE_SEPARATOR)) {
        if (line.charAt(0) === '#') continue;

        const separator = line.indexOf('=');

        if (separator <= 0) continue;

        const key = line.substring(0, separator).trim();
        data[key] = normalizeLocalizationValue(line.substring(separator + 1));
    }

    return data;
};

export const normalizeLocalizationMap = (source: Record<string, unknown>): Record<string, string> => {
    const data: Record<string, string> = {};

    for (const key in source) {
        const raw = source[key];

        if (!key.length || (typeof raw !== 'string')) continue;

        data[key] = normalizeLocalizationValue(raw);
    }

    return data;
};

/** The JSON map when the body is one, Flash's text file otherwise. */
export const parseLocalizationData = (body: string): Record<string, string> => {
    const trimmed = body.trimStart();

    if (trimmed.startsWith('{')) return normalizeLocalizationMap(JSON.parse(trimmed) as Record<string, unknown>);

    return parseLocalizationText(body);
};
