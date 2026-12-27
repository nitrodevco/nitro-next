import { useCatalogStore } from '#base/context/catalog';
import { useIsWindowVisible } from '#base/context/system';
import { CatalogClubBuyConfirmationView } from '#base/views/catalog/club/CatalogClubBuyConfirmationView';
import { CatalogClubCenterView } from '#base/views/catalog/club/CatalogClubCenterView';
import { CatalogClubExtendConfirmationView } from '#base/views/catalog/club/CatalogClubExtendConfirmationView';
import { CatalogClubGiftConfirmationView } from '#base/views/catalog/club/CatalogClubGiftConfirmationView';
import { CatalogVipBenefitsView } from '#base/views/catalog/club/CatalogVipBenefitsView';

/**
 * The club windows and the club centre, mounted beside the catalogue inside its store's provider
 * (`CatalogWrapper`). They go straight on the desktop, not in the catalogue window, so they stay up
 * with the catalogue closed. The server can offer the club extension at any time.
 */
export const CatalogClubComponent = () => {
    const isClubCenterVisible = useIsWindowVisible('club_center');
    const vipBenefitsVisible = useCatalogStore(x => x.vipBenefitsVisible);

    return (
        <>
            {isClubCenterVisible && <CatalogClubCenterView />}
            <CatalogClubBuyConfirmationView />
            <CatalogClubExtendConfirmationView />
            <CatalogClubGiftConfirmationView />
            {vipBenefitsVisible && <CatalogVipBenefitsView />}
        </>
    );
};
