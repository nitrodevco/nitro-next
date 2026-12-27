/**
 * Gives the theme (`@nitrodevco/nitro-theme`) the client's asset bundles, config and window stacking
 * before anything is drawn. Imported by the theme's barrel, so every import of `#base/theme` has it
 * configured.
 */
import { configureThemeHost } from '@nitrodevco/nitro-theme';

import { systemStore, useConfigValue, useWindowZIndex } from '#base/context/system';
import { lazyBundleForAsset, loadAssetBundle } from '#base/utils';

configureThemeHost({
    loadAssetBundle,
    lazyBundleForAsset,
    useConfigValue,
    useWindowZIndex,
    bringWindowToFront: id => systemStore.getState().bringWindowToFront(id),
    releaseWindow: id => systemStore.getState().releaseWindow(id),
});
