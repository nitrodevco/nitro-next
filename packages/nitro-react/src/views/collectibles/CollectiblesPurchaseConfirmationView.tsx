/**
 * The purchase confirmation of a mint token pack or a collectibles shop offer, in the layout
 * `CatalogPurchaseConfirmationView` draws for a catalogue offer. Packs are priced in silver and shop
 * offers in emeralds. Buying disables both buttons until the answer takes the dialog down.
 *
 * With `disclaimer.credit_spending.enabled`, the disclaimer's checkbox must be ticked before the buy
 * button is enabled.
 */
import { useState } from 'react';

import { closeCollectiblesPurchase, confirmCollectiblesPurchase } from '#base/commands';
import { useCollectiblesStore } from '#base/context/collectibles';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigBoolean, useConfigData, useSystemStore } from '#base/context/system';
import { LayoutImage, TemplateWindow, ThemeImage, useTemplate, useTemplateFrame } from '#base/theme';
import { priceDisplayBindings } from '#base/views/catalog/page/widgets/catalogPrice';
import { CollectiblesPreviewSlots, CollectiblesProductPreview } from '#base/views/shared/CollectiblesProductPreview';

/** The frame's colour here, in place of the catalogue's blue. */
const COLLECTIBLES_PURCHASE_COLOR = 2763306;
/** The price units of silver and emeralds. */
const PRICE_UNIT_SILVER = 1000;
const PRICE_UNIT_EMERALD = 1001;
/** The effect previewer's temporary room for `nft_image`. */
const PURCHASE_PREVIEW_ROOM_ID = 1003;

/** `product_image.xml` in the 126 x 152 `nft_image` widget. */
const NFT_IMAGE_SLOTS: CollectiblesPreviewSlots = {
    productPreview: { left: 0, top: 0, width: 126, height: 152 },
    placeholder: { left: 0, top: 0, width: 126, height: 152, src: LayoutImage('habbo-window-manager-com/collectables_collection_default.png'), centered: true },
    unknown: { left: 0, top: 0, width: 126, height: 152, src: LayoutImage('habbo-window-manager-com/collectables_icon_curator_stamp_large.png'), stretched: false },
    badge: { left: 0, top: 0, width: 126, height: 152, zoom: 2 },
    pet: { left: 0, top: 0, width: 126, height: 152, zoom: 1, shrinkOnOverflow: false },
    avatar: { left: 18, top: 11, width: 90, height: 130 },
    effect: { left: 13, top: -4, width: 100, height: 260, roomId: PURCHASE_PREVIEW_ROOM_ID },
};

export const CollectiblesPurchaseConfirmationView = () => {
    const { send } = useWebSocketContext();
    const purchaseOffer = useCollectiblesStore(x => x.purchaseOffer);
    const purchasing = useCollectiblesStore(x => x.purchasing);
    const preview = useCollectiblesStore(x => x.purchasePreview);
    const productCode = purchaseOffer?.offer.productCode ?? '';
    const productName = useSystemStore(x => x.productData[productCode]?.name);
    const config = useConfigData();
    const disclaimerEnabled = (useConfigBoolean('disclaimer.credit_spending.enabled'));
    // Accepted for the offer on show only; a new offer starts unticked.
    const [ acceptedFor, setAcceptedFor ] = useState<unknown>(undefined);
    const priceDisplay = useTemplate('habbo-catalog-com/price_display');
    const frame = useTemplateFrame({ id: 'collectibles-purchase-confirmation', centered: true, onTop: true, rememberPosition: false, onClose: closeCollectiblesPurchase });

    if (!purchaseOffer || !priceDisplay) return null;

    const isNft = (purchaseOffer.kind === 'nft');
    const disclaimerAccepted = !disclaimerEnabled || (acceptedFor === purchaseOffer);
    const price = isNft
        ? { amount: purchaseOffer.offer.emeraldPrice, unit: PRICE_UNIT_EMERALD }
        : { amount: purchaseOffer.offer.silverPrice, unit: PRICE_UNIT_SILVER };

    return (
        <TemplateWindow
            id="habbo-catalog-com/purchase_confirmation"
            frame={frame}
            bindings={{
                '': { color: COLLECTIBLES_PURCHASE_COLOR },
                product_image: {
                    asset: '',
                    children: !isNft && (
                        <ThemeImage
                            src={LayoutImage('habbo-catalog-com/minting_token_large.png')}
                            bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center' }}
                            layout={{ position: 'absolute', left: 0, top: 0, width: 126, height: 152 }}
                        />
                    ),
                },
                nft_image: {
                    visible: isNft,
                    children: isNft && (
                        <CollectiblesProductPreview
                            preview={preview}
                            slots={NFT_IMAGE_SLOTS}
                        />
                    ),
                },
                product_name: { caption: productName ?? '' },
                quantity: { visible: false },
                freeQuantity: { visible: false },
                // A price of nothing is 0 credits.
                purchase_cost_box: { items: [ { key: 'price_display', from: priceDisplay, bindings: priceDisplayBindings([ (price.amount > 0) ? price : { amount: 0, unit: -1 } ], config) } ] },
                disclaimer: { visible: disclaimerEnabled },
                spending_disclaimer: {
                    selected: disclaimerAccepted,
                    onPointerTap: () => setAcceptedFor(disclaimerAccepted ? undefined : purchaseOffer),
                },
                raffle_container: { visible: false },
                cancel_button: { disabled: purchasing, onPointerTap: () => !purchasing && closeCollectiblesPurchase() },
                buy_button: { disabled: purchasing || !disclaimerAccepted, onPointerTap: () => !purchasing && disclaimerAccepted && confirmCollectiblesPurchase(send) },
            }}
        />
    );
};
