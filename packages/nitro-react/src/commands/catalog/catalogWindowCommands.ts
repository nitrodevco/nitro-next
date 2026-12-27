/**
 * The toolbar's catalogue and Builders Club icons (`toggleCatalog`). Each catalogue type has its own
 * window and one is shown at a time: toggling the shown type hides it, toggling the other swaps
 * them. Without `builders.club.enabled`, only staff (`hasSecurity(5)`) get the Builders Club
 * catalogue; everyone else gets the normal one.
 */
import { CatalogTypeEnum } from '@nitrodevco/nitro-api';

import { getCatalogWindowName } from '#base/context/catalog';
import { configBoolean, systemStore } from '#base/context/system';
import { ClientGates, hasClientGate } from '#base/context/user';

export const toggleCatalog = (catalogType: CatalogTypeEnum) => {
    const { visibleWindows, showWindow, hideWindow } = systemStore.getState();

    if (!hasClientGate(ClientGates.BuildersClubCatalog) && (!configBoolean('builders.club.enabled'))) catalogType = CatalogTypeEnum.Normal;

    const name = getCatalogWindowName(catalogType);
    const otherName = getCatalogWindowName((catalogType === CatalogTypeEnum.BuildersClub) ? CatalogTypeEnum.Normal : CatalogTypeEnum.BuildersClub);

    if (visibleWindows[otherName]) {
        hideWindow(otherName);
        showWindow(name);

        return;
    }

    if (visibleWindows[name]) hideWindow(name);
    else showWindow(name);
};
