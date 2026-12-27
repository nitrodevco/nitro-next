import { useConfigBoolean } from '#base/context/system';

/** The `wired.menu.enabled` config flag, `false` when the key is missing. */
export const useWiredMenuEnabled = () => useConfigBoolean('wired.menu.enabled');
