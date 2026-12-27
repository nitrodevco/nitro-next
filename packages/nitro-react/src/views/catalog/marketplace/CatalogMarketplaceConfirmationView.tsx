import { useState } from 'react';

import { confirmMarketplacePurchase, confirmPrivateMarketplacePurchase } from '#base/commands';
import { useCatalogMarketplaceActions, useCatalogStore, useCatalogStoreApi } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigBoolean, useSystemStore, useTranslation } from '#base/context/system';
import { TemplateWindow } from '#base/theme';
import { getMarketplaceOfferTexts, MARKETPLACE_PURCHASE_CONFIRM_TYPE_HIGHER, MARKETPLACE_PURCHASE_CONFIRM_TYPE_NORMAL } from '#base/utils';

import { marketplaceOfferImageBindings } from './marketplaceOfferImage';

/** The frame's height, and the `disclaimer` container's, which comes off it when the disclaimer is off. */
const FRAME_HEIGHT = 255;
const DISCLAIMER_HEIGHT = 24;

/**
 * The marketplace purchase confirmation (`MarketplaceConfirmationDialog`), built anew for each
 * confirmation. With `disclaimer.credit_spending.enabled` (the hotel leaves it off) buy waits for
 * the disclaimer's checkbox. For a private offer, buy buys that offer instead. The dialog belongs to
 * the marketplace logic, not the page, so it stays up when the catalogue closes.
 */
export const CatalogMarketplaceConfirmationView = () => {
    const confirmation = useCatalogStore(x => x.marketplaceConfirmation);
    const averagePricePeriod = useCatalogStore(x => x.marketplaceAveragePricePeriod);
    const { setMarketplaceConfirmation } = useCatalogMarketplaceActions();
    const store = useCatalogStoreApi();
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const wallItems = useSystemStore(x => x.wallItems);
    const hasAverageText = useSystemStore(x => x.localizations['catalog.marketplace.offer_details.average_price'] !== undefined);
    const hasCountText = useSystemStore(x => x.localizations['catalog.marketplace.offer_details.offer_count'] !== undefined);
    const disclaimerEnabled = (useConfigBoolean('disclaimer.credit_spending.enabled'));
    // Accepted for the confirmation on show only.
    const [ accepted, setAccepted ] = useState<{ for: unknown; value: boolean }>({ for: undefined, value: false });
    const [ frame ] = useState(() => ({ id: 'catalog-marketplace-purchase-confirmation', centered: true, rememberPosition: false, onClose: () => setMarketplaceConfirmation(undefined) }));

    if (!confirmation) return null;

    const { type, offer } = confirmation;
    const disclaimerAccepted = !disclaimerEnabled || ((accepted.for === confirmation) && accepted.value);
    const { name } = getMarketplaceOfferTexts(offer, wallItems, t);

    let headerText: string | undefined = undefined;

    if (type === MARKETPLACE_PURCHASE_CONFIRM_TYPE_NORMAL) headerText = '${catalog.marketplace.confirm_header}';
    if (type === MARKETPLACE_PURCHASE_CONFIRM_TYPE_HIGHER) headerText = '${catalog.marketplace.confirm_higher_header}';

    const hide = () => setMarketplaceConfirmation(undefined);

    const buy = () => {
        if (confirmation.privateListSerial !== undefined) confirmPrivateMarketplacePurchase(send, store, offer.offerId, confirmation.privateListSerial);
        else confirmMarketplacePurchase(send, offer.offerId);

        hide();
    };

    return (
        <TemplateWindow
            // As in Flash, a new confirmation is built afresh.
            key={`${offer.offerId}:${type}`}
            id="habbo-catalog-com/marketplace_purchase_confirmation"
            frame={frame}
            height={FRAME_HEIGHT - (disclaimerEnabled ? 0 : DISCLAIMER_HEIGHT)}
            bindings={{
                ...marketplaceOfferImageBindings(offer, false),
                header_text: { caption: headerText },
                item_name: { caption: name },
                item_price: { caption: t('catalog.marketplace.confirm_price', '', { price: String(offer.price) }) },
                item_average_price: hasAverageText
                    ? { caption: t('catalog.marketplace.offer_details.average_price', '', { days: String(averagePricePeriod), average: (offer.averagePrice === 0) ? ' - ' : String(offer.averagePrice) }) }
                    : { visible: false },
                offer_count: hasCountText
                    ? { caption: t('catalog.marketplace.offer_details.offer_count', '', { count: String(offer.offerCount) }) }
                    : { visible: false },
                buy_button: { disabled: !disclaimerAccepted, onPointerTap: buy },
                cancel_button: { onPointerTap: hide },
                disclaimer: { visible: disclaimerEnabled },
                spending_disclaimer: { selected: disclaimerAccepted, onPointerTap: () => setAccepted({ for: confirmation, value: !disclaimerAccepted }) },
            }}
        />
    );
};
