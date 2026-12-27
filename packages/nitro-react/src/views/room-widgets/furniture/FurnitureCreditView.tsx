import { useTranslation } from '#base/context/system';
import { TemplateWindow, useTemplateFrame } from '#base/theme';
import { openHabboMainPage } from '#base/utils';

/**
 * The redeem prompt for a credit furni (`CreditFurniWidget`, `credit_redeem`). Exchanging destroys
 * the furni, so as in Flash it asks first rather than redeeming on use. The `read_more` link is
 * hidden for an NFT credit, and otherwise opens `widget.furni.info.url` when that is a web address.
 */
export interface FurnitureCreditViewProps {
    /** Credits the bag, bar or coin is worth. */
    value: number;
    /** An NFT credit furni: the prompt is worded differently and has a second sentence. */
    isNftCredit: boolean;
    onExchange: () => void;
    onClose: () => void;
}

/** Where Flash creates the window. */
const WINDOW_POSITION = { x: 100, y: 100 };

export const FurnitureCreditView = ({ value, isNftCredit, onExchange, onClose }: FurnitureCreditViewProps) => {
    const t = useTranslation();
    const frame = useTemplateFrame({ id: 'creditExchangeTitle', defaultPosition: WINDOW_POSITION, rememberPosition: false, onClose });
    const description = t(isNftCredit ? 'nft.creditfurni.redeem.description' : 'widgets.furniture.credit.redeem.value', '', { value: value.toString() });

    const openInfoUrl = () => {
        const url = t('widget.furni.info.url');

        if (url.indexOf('http') === 0) openHabboMainPage(url);
    };

    return (
        <TemplateWindow
            id="habbo-room-ui-com/credit_redeem"
            frame={frame}
            bindings={{
                exchange_text: { caption: isNftCredit ? `${description} ${t('nft.creditfurni.redeem.prompt')}` : description },
                cancel: { onPointerTap: onClose },
                exchange: { onPointerTap: onExchange },
                link: { visible: !isNftCredit, onPointerTap: openInfoUrl },
            }}
        />
    );
};
