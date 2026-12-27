import { TargetedOffer } from '#base/context/targeted-offers';
import { useTargetedOfferDialog } from '#base/hooks';
import { TemplateWindow } from '#base/theme';

import { catalogTemplateId } from '../page/catalogTemplates';
import { targetedOfferDialogBindings } from './targetedOfferDialogBindings';

/**
 * The targeted offer dialog in its variation layout, used when `targeted.offer.override.layout.<id>`
 * names it. It has no title, description or price elements: the picture carries them.
 */
export interface TargetedOfferDialogVariationViewProps {
    offer: TargetedOffer;
}

export const TargetedOfferDialogVariationView = ({ offer }: TargetedOfferDialogVariationViewProps) => {
    const model = useTargetedOfferDialog(offer);

    return (
        <TemplateWindow
            id={catalogTemplateId('targeted_offer_dialog_variation_xml')}
            frame={{ id: 'targeted-offer-dialog', centered: true, rememberPosition: false, onClose: model.onClose }}
            bindings={targetedOfferDialogBindings(model)}
        />
    );
};
