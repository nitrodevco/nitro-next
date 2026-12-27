import { maximizeMallOffer } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigValue, useTranslation } from '#base/context/system';
import { HabboMallOffer, useTargetedOfferStore } from '#base/context/targeted-offers';
import { Box, TemplateWindow } from '#base/theme';

import { catalogTemplateId } from '../page/catalogTemplates';

const IMAGE_DEFAULT_URL = 'targetedoffers/offer_default_icon.png';

/**
 * The docked Habbo Mall offer (`MallOfferMinimizedView`). It takes the same dock place as
 * `TargetedOfferMinimizedView` (`targeted_offer`, priority 13), so it is mounted in the same place
 * in the extension column. A press anywhere on it maximizes the offer.
 */
export const MallOfferMinimizedView = () => {
    const mallOffer = useTargetedOfferStore(x => x.mallOffer);
    const view = useTargetedOfferStore(x => x.view);

    if (!mallOffer || (view !== 'mallMinimized')) return null;

    return <MallOfferMinimizedContent offer={mallOffer} />;
};

const MallOfferMinimizedContent = ({ offer }: { offer: HabboMallOffer }) => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const imageLibraryUrl = useConfigValue<string>('image.library.url') ?? '';

    return (
        <Box layout={{ position: 'relative', marginTop: 2, flexShrink: 0 }}>
            <TemplateWindow
                id={catalogTemplateId('targeted_offer_minimized_xml')}
                bindings={{
                    '': { onPointerTap: () => maximizeMallOffer(send, offer) },
                    txt_title: { caption: t(offer.title, offer.title) },
                    bmp_icon: { asset: `${imageLibraryUrl}${IMAGE_DEFAULT_URL}` },
                }}
            />
        </Box>
    );
};
