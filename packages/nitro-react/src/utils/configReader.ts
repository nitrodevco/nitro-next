/**
 * Reads the client config, which stands in for the hotel's `external_variables`, as Flash does:
 *
 * - `configString`: the value as text with `${key}` placeholders filled from other values, `''` when
 *   unset. A number or flag in the JSON reads as its text (`true` as `"true"`).
 * - `configBoolean`: true for `"1"` and `"true"` in any case (a JSON `true` or `1` alike); anything
 *   else, unset included, is false.
 * - `configInteger`: AS3's `int()` of the value, `fallback` when unset. Text that is no number is 0,
 *   and no placeholder is filled.
 * - `resolve`: fills the placeholders of any string, such as a layout's `asset_uri`.
 *
 * The method names matter: `scripts/drift/config_keys.py` sees every literal key read through them,
 * so destructure the reader and call `configString('landing.view.bgtiming')`.
 */
export const configReader = (config: Record<string, unknown>) => {
    /** Undefined when unset. */
    const text = (key: string): string | undefined => {
        const value = config[key];

        return ((typeof value === 'string') || (typeof value === 'number') || (typeof value === 'boolean')) ? String(value) : undefined;
    };

    const resolve = (value: string): string => value.replace(/\$\{([^}]*)\}/g, (match, name: string) => text(name) ?? match);

    const configString = (key: string): string => {
        const value = text(key);

        return (value === undefined) ? '' : resolve(value);
    };

    const configBoolean = (key: string): boolean => {
        const value = text(key);

        return (value === '1') || (value?.toLowerCase() === 'true');
    };

    const configInteger = (key: string, fallback: number): number => {
        const value = text(key);

        return (value === undefined) ? fallback : (Number(value) | 0);
    };

    /** An empty value counts as set. */
    const configHas = (key: string): boolean => text(key) !== undefined;

    return { configString, configBoolean, configInteger, configHas, resolve };
};
