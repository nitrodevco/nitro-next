/** The window each catalogue type is shown in. The Builders Club one has no tabs. */
import { CatalogTypeEnum } from '@nitrodevco/nitro-api';

export type CatalogWindowName = 'catalog' | 'builders_catalog';

export const getCatalogWindowName = (catalogType: CatalogTypeEnum): CatalogWindowName => ((catalogType === CatalogTypeEnum.BuildersClub) ? 'builders_catalog' : 'catalog');

/**
 * The Builders Club catalogue has no tabs (`client.desktop.use.non.tabbed.catalog` is not set for
 * the hotel).
 */
export const isNonTabbedCatalog = (catalogType: CatalogTypeEnum): boolean => (catalogType === CatalogTypeEnum.BuildersClub);

/**
 * Whether `catalogType` is the active catalogue: the Builders Club one while its window is showing,
 * the normal one otherwise. Both windows' stores hear every catalogue packet; the ones Flash answers
 * once (an alert, the lazy offer for the page on show) are answered by this one only.
 */
export const isActiveCatalogType = (catalogType: CatalogTypeEnum, visibleWindows: Partial<Record<CatalogWindowName, unknown>>): boolean => {
    const buildersVisible = !!visibleWindows.builders_catalog;

    return (catalogType === CatalogTypeEnum.BuildersClub) ? buildersVisible : !buildersVisible;
};
