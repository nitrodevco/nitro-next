/**
 * The Habbo Club benefits window (`VipBenefitsWindow`, `vip_benefits`), shown while
 * `catalog.vip.benefits.enabled`. Only the header's close button does anything.
 */
import { useCatalogClubActions } from '#base/context/catalog';
import { TemplateWindow } from '#base/theme';

import { catalogTemplateId } from '../page/catalogTemplates';

export const CatalogVipBenefitsView = () => {
    const { setVipBenefitsVisible } = useCatalogClubActions();

    return (
        <TemplateWindow
            id={catalogTemplateId('vip_benefits')}
            frame={{ id: 'vip-benefits', centered: true, rememberPosition: false, onClose: () => setVipBenefitsVisible(false) }}
        />
    );
};
