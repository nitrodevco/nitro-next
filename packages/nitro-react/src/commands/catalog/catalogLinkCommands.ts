/**
 * The clickable elements of a catalogue page (`LocalizationCatalogWidget`). A layout view calls
 * `followCatalogPageLink(page, '<element name>')` from the element's click.
 *
 * As in Flash, `pets3` is clickable with no case and falls through to the log line. Its cases that
 * no layout can reach are left out.
 */
import { NitroLogger } from '@nitrodevco/nitro-api';

import { CatalogLocalizedPage } from '#base/context/catalog';
import { configString, systemStore } from '#base/context/system';
import { openHabboMainPage } from '#base/utils';

/**
 * Shows the "leaving the hotel" alert and opens the page in the hotel's main browser window. An
 * empty link does nothing.
 */
export const openCatalogExternalLink = (url: string) => {
    if (!url.length) return;

    const { showAlert, getLocalizationValue } = systemStore.getState();

    showAlert(getLocalizationValue('catalog.alert.external.link.title'), getLocalizationValue('catalog.alert.external.link.desc'));

    openHabboMainPage(url);
};

/** By the page's layout code. */
export const followCatalogPageLink = (page: CatalogLocalizedPage, elementName: string) => {
    const { getLocalizationValue } = systemStore.getState();

    switch (page.layoutCode) {
        case 'club_buy':
            if (elementName === 'club_link') openCatalogExternalLink(configString('link.format.club'));
            return;
        case 'mad_money':
            if (elementName === 'ctlg_madmoney_button') openCatalogExternalLink(configString('link.format.madmoney'));
            return;
        case 'monkey':
            if ((elementName === 'ctlg_teaserimg_1_region') || (elementName === 'ctlg_special_img_region')) openCatalogExternalLink(getLocalizationValue('link.format.monkey', 'http://store.apple.com/'));
            return;
        case 'niko':
            if ((elementName === 'ctlg_teaserimg_1_region') || (elementName === 'ctlg_special_img_region')) openCatalogExternalLink(getLocalizationValue('link.format.niko', 'http://itunes.apple.com/us/app/niko/id481670205?mt=8'));
            return;
        default:
            NitroLogger.log('[Localization Catalog Widget] Unhandled link clicked', page.layoutCode, elementName);
    }
};
