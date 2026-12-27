import { IPurchasableOffer } from '@nitrodevco/nitro-api';
import { useState } from 'react';

import { maximizeTargetedOffer, purchaseTargetedOffer } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigBoolean, useConfigData } from '#base/context/system';
import { TargetedOffer } from '#base/context/targeted-offers';
import { useTargetedOfferLocalization } from '#base/hooks';
import { TemplateWindow, useTemplateLibrary } from '#base/theme';

import { CATALOG_LIBRARY, catalogTemplateId } from '../page/catalogTemplates';
import { priceDisplayItem } from '../page/widgets/catalogPrice';

/**
 * The purchase confirmation of a targeted offer (`TargetedOfferPurchaseConfirmationView`).
 *
 * `disclaimer` shows only with `disclaimer.credit_spending.enabled`, and its checkbox changes
 * nothing: the buy button stays live either way, as in Flash. Cancel and the header close go back to
 * the dialog.
 */
export interface TargetedOfferPurchaseConfirmationViewProps {
    offer: TargetedOffer;
    quantity: number;
}

/**
 * A `TargetedOffer` as the `IPurchasableOffer` that `getPriceArray` reads: no bundle discount and no
 * silver.
 */
const asPurchasableOffer = (offer: TargetedOffer) => ({
    priceInCredits: offer.priceInCredits,
    priceInActivityPoints: offer.priceInActivityPoints,
    activityPointType: offer.activityPointType,
    priceInSilver: -1,
    bundlePurchaseAllowed: false,
}) as IPurchasableOffer;

export const TargetedOfferPurchaseConfirmationView = ({ offer, quantity }: TargetedOfferPurchaseConfirmationViewProps) => {
    const { send } = useWebSocketContext();
    const getLocalization = useTargetedOfferLocalization(offer);
    const config = useConfigData();
    const templates = useTemplateLibrary(CATALOG_LIBRARY);
    const disclaimerEnabled = (useConfigBoolean('disclaimer.credit_spending.enabled'));
    const multiplePurchaseEnabled = (useConfigBoolean('catalog.multiple.purchase.enabled'));
    const [ disclaimerSelected, setDisclaimerSelected ] = useState(false);

    const maximize = () => maximizeTargetedOffer(send, offer);

    return (
        <TemplateWindow
            id={catalogTemplateId('targeted_offer_purchase_confirmation_xml')}
            frame={{ id: 'targeted-offer-purchase-confirmation', centered: true, rememberPosition: false, onClose: maximize }}
            bindings={{
                disclaimer: { visible: disclaimerEnabled },
                spending_disclaimer: { selected: disclaimerSelected, onPointerTap: () => setDisclaimerSelected(value => !value) },
                product_name: { caption: getLocalization(offer.title) },
                quantity: { caption: (multiplePurchaseEnabled && (quantity > 1)) ? `X ${quantity}` : '' },
                purchase_cost_box: { items: templates ? [ priceDisplayItem(templates, asPurchasableOffer(offer), { config, quantity }) ] : [] },
                cancel_button: { onPointerTap: maximize },
                buy_button: { onPointerTap: () => purchaseTargetedOffer(send, offer, quantity) },
            }}
        />
    );
};
