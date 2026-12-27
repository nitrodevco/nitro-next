import { TARGETED_OFFER_DIALOG_VARIATION_LAYOUT, useTargetedOfferStore } from '#base/context/targeted-offers';
import { MallOfferDialogView } from '#base/views/catalog/targeted-offers/MallOfferDialogView';
import { TargetedOfferDialogVariationView } from '#base/views/catalog/targeted-offers/TargetedOfferDialogVariationView';
import { TargetedOfferDialogView } from '#base/views/catalog/targeted-offers/TargetedOfferDialogView';
import { TargetedOfferPurchaseConfirmationView } from '#base/views/catalog/targeted-offers/TargetedOfferPurchaseConfirmationView';

/**
 * Mounts the targeted offer's dialog, purchase confirmation or Habbo Mall offer dialog, whichever
 * `targetedOfferStore` says is up (`OfferController`). The minimized views are toolbar extensions in
 * `MainView`'s extension column.
 */
export const TargetedOfferComponent = () => {
    const offer = useTargetedOfferStore(x => x.offer);
    const view = useTargetedOfferStore(x => x.view);
    const dialogLayout = useTargetedOfferStore(x => x.dialogLayout);
    const quantity = useTargetedOfferStore(x => x.quantity);
    const mallOffer = useTargetedOfferStore(x => x.mallOffer);

    if (mallOffer && (view === 'mallDialog')) return <MallOfferDialogView offer={mallOffer} />;

    if (!offer) return null;

    if (view === 'dialog') {
        if (dialogLayout === TARGETED_OFFER_DIALOG_VARIATION_LAYOUT) return <TargetedOfferDialogVariationView offer={offer} />;

        return <TargetedOfferDialogView offer={offer} />;
    }

    if (view === 'confirmation') return (
        <TargetedOfferPurchaseConfirmationView
            offer={offer}
            quantity={quantity}
        />
    );

    return null;
};
