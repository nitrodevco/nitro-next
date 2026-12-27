/**
 * The text under `key` (else `default`, else the key itself, as in Flash), with `%itemsleft%`
 * replaced by the offer's `purchaseLimit`.
 */
import { useTranslation } from '#base/context/system';
import { TargetedOffer } from '#base/context/targeted-offers';

export const useTargetedOfferLocalization = (offer: TargetedOffer) => {
    const t = useTranslation();

    return (key: string, defaultValue: string = '') => t(key, defaultValue || key, { itemsleft: String(offer.purchaseLimit) });
};
