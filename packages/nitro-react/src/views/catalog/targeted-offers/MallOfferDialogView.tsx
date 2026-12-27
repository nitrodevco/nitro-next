import { closeHabboMallOffer, openHabboMallOffer } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigValue, useTranslation } from '#base/context/system';
import { HabboMallOffer } from '#base/context/targeted-offers';
import { TemplateWindow } from '#base/theme';

import { catalogTemplateId } from '../page/catalogTemplates';

/**
 * The Habbo Mall offer's dialog (`MallOfferDialogView`). The title goes through the texts and stays
 * as it is when it is no key. Closing or buying docks the offer in the toolbar.
 */
export interface MallOfferDialogViewProps {
    offer: HabboMallOffer;
}

export const MallOfferDialogView = ({ offer }: MallOfferDialogViewProps) => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const imageLibraryUrl = useConfigValue<string>('image.library.url') ?? '';
    const title = t(offer.title, offer.title);

    return (
        <TemplateWindow
            id={catalogTemplateId('targeted_offer_habbomall_xml')}
            frame={{ id: 'targeted-offer-habbomall', centered: true, rememberPosition: false, onClose: () => closeHabboMallOffer(send, offer) }}
            bindings={{
                '': { caption: title },
                txt_title: { caption: title },
                ...(offer.imageUrl.length > 0) && { bmp_illustration: { asset: `${imageLibraryUrl}${offer.imageUrl}` } },
                btn_buy: { onPointerTap: () => openHabboMallOffer(send, offer) },
            }}
        />
    );
};
