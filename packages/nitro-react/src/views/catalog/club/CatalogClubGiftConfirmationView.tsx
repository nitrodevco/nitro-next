/**
 * Picking a club gift (`ClubGiftConfirmationDialog`, `club_gift_confirmation`): the gift's name and
 * its product icon, or the deal picture for a bundle, with `x<count>` for a multi offer only.
 */
import { IPurchasableOffer } from '@nitrodevco/nitro-api';

import { confirmClubGift } from '#base/commands';
import { useCatalogClubActions, useCatalogStore, useCatalogStoreApi } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { TemplateWindow } from '#base/theme';
import { getOfferProduct } from '#base/utils';

import { CatalogProductIconView } from '../CatalogProductIconView';
import { catalogTemplateId } from '../page/catalogTemplates';
import { useClubGiftIcon } from './useClubGiftIcon';

const ClubGiftDialog = ({ offer }: { offer: IPurchasableOffer }) => {
    const { setClubGiftConfirmation } = useCatalogClubActions();
    const store = useCatalogStoreApi();
    const { send } = useWebSocketContext();
    const { bundleIcon, product, multiCount } = useClubGiftIcon(offer);
    const close = () => setClubGiftConfirmation(undefined);

    return (
        <TemplateWindow
            id={catalogTemplateId('club_gift_confirmation')}
            frame={{ id: 'club-gift-confirmation', centered: true, rememberPosition: false, onClose: close }}
            bindings={{
                item_name: { caption: getOfferProduct(offer)?.productData?.name ?? '' },
                image: bundleIcon
                    ? { asset: 'habbo-catalog-com-ctlg_pic_deal_icon_narrow' }
                    : {
                            children: product && (
                                <CatalogProductIconView
                                    product={product}
                                    width={46}
                                    height={46}
                                />
                            ),
                        },
                multiContainer: { visible: multiCount !== undefined },
                multiCounter: { caption: (multiCount !== undefined) ? `x${multiCount}` : '' },
                select_button: { onPointerTap: () => confirmClubGift(send, store) },
                cancel_button: { onPointerTap: close },
            }}
        />
    );
};

export const CatalogClubGiftConfirmationView = () => {
    const offer = useCatalogStore(x => x.clubGiftConfirmation);

    if (!offer) return null;

    return (
        <ClubGiftDialog
            key={offer.offerId}
            offer={offer}
        />
    );
};
