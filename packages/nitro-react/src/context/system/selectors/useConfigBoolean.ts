import { configReader } from '#base/utils/configReader';

import { useConfigData } from './useConfigData';

/**
 * A configuration flag: `"1"` or `"true"` in any case, or a JSON `true` or `1`. An unset key gives
 * `fallback`; any other value is `false`.
 *
 * Use it rather than `useConfigValue<boolean>(key) === true`, which reads a hotel's `"1"` or
 * `"true"` as off.
 */
export const useConfigBoolean = (key: string, fallback: boolean = false): boolean => {
    const config = useConfigData();

    if ((config[key] === undefined) || (config[key] === null)) return fallback;

    return configReader(config).configBoolean(key);
};
