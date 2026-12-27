/**
 * The badge name and description texts. A badge's own key wins over its base's; `%roman%` is the
 * level as a roman numeral and, in a description, `%limit%` the point limit from
 * `BadgePointLimitsMessage` (0 when none).
 */

type Translate = (key: string, defaultValue?: string, replacements?: Record<string, string>) => string;

/** For `%roman%`. */
const ROMAN_NUMERALS: readonly string[] = [ 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV', 'XXVI', 'XXVII', 'XXVIII', 'XXIX', 'XXX' ];

/** The level is the code's trailing digits, 1 without any. */
export const getBadgeBaseAndLevel = (code: string): { base: string; level: number } => {
    let at = code.length - 1;

    while ((at > 0) && (code.charCodeAt(at) >= 48) && (code.charCodeAt(at) <= 57)) at--;

    const digits = code.substring(at + 1);

    return { base: code.substring(0, at + 1), level: digits.length ? parseInt(digits) : 1 };
};

const getRomanNumeral = (level: number) => ROMAN_NUMERALS[Math.max(0, level - 1)] ?? '';

/** The first key with a text, or the first key. */
const getExistingKey = (t: Translate, keys: string[]): string => keys.find(key => (t(key, '') !== '')) ?? keys[0];

/** A badge with no name of its own or its base's shows its key. */
export const getBadgeName = (t: Translate, code: string): string => {
    const { base, level } = getBadgeBaseAndLevel(code);
    const key = getExistingKey(t, [ `badge_name_${code}`, `badge_name_${base}` ]);

    return t(key, key, { roman: getRomanNumeral(level) });
};

/** Empty when neither the badge nor its base has a description. */
export const getBadgeDesc = (t: Translate, code: string, pointLimits: Record<string, number>): string => {
    const { base, level } = getBadgeBaseAndLevel(code);
    const key = getExistingKey(t, [ `badge_desc_${code}`, `badge_desc_${base}` ]);
    const text = t(key, key, { limit: String(pointLimits[code] ?? 0), roman: getRomanNumeral(level) });

    return (text === key) ? '' : text;
};

/** A badge's owner count is shown between 1 and 999. */
export const shouldShowBadgeOwnerCount = (ownerCount: number | undefined): boolean => (ownerCount !== undefined) && (ownerCount > 0) && (ownerCount < 1000);
