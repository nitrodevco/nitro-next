/**
 * The rare that every so many credits spent buys, and how far the user is from the next one
 * (`BonusRarePromoWidget`).
 *
 * Hidden until the server has named a rare, but it keeps its place in the grid. Its texts and bar
 * wait for the rare's product data.
 */
import { openCreditsHabblet } from '#base/commands';
import { hotelViewColorableBindings, HotelViewCommonSettings, hotelViewProperty, useConfigData, useSystemStore, useTranslation } from '#base/context/system';
import { Box, TemplateBindings, TemplateWindow, TemplateWindows } from '#base/theme';

/** The widget's size, which the grid keeps while it is hidden. */
const WIDTH = 602;
const HEIGHT = 75;

/** Where the bar's fill starts and how wide it can grow. */
const BAR_FILL_X = 4;
const BAR_FILL_WIDTH = 292;

/** The texts the hotel's widget settings colour. */
const COLORABLE = [ 'header' ] as const;

export interface HotelViewBonusRareWidgetProps {
    settings: HotelViewCommonSettings;
}

export const HotelViewBonusRareWidget = ({ settings }: HotelViewBonusRareWidgetProps) => {
    const bonusRare = useSystemStore(x => x.hotelViewBonusRare);
    const product = useSystemStore(x => x.productData[bonusRare?.productType ?? '']);
    const config = useConfigData();
    const t = useTranslation();

    if (!bonusRare) return (
        <Box
            visible={false}
            layout={{ width: WIDTH, height: HEIGHT }}
        />
    );

    const total = bonusRare.totalCoinsForBonus;
    const spent = total - bonusRare.coinsStillRequiredToBuy;
    const fill = (product && (total > 0)) ? Math.trunc((spent / total) * BAR_FILL_WIDTH) : 0;

    const bindings: TemplateBindings = hotelViewColorableBindings(settings, COLORABLE, {
        '': { visible: bonusRare.productClassId !== -1 },
        preview: { visible: false },
        promo_image: { visible: !!product, asset: hotelViewProperty(config, 'landing.view.bonus.rare.image.uri') },
        header: { visible: !!product, caption: product ? t('landing.view.bonus.rare.header', '', { rarename: product.name, amount: String(total) }) : '' },
        progress_bar_cont: { visible: !!product },
        status: { caption: t('landing.view.bonus.rare.status', '', { amount: String(bonusRare.coinsStillRequiredToBuy), total: String(total) }) },
        bar_a_c: { visible: fill > 0 },
        buy_button: { onPointerTap: openCreditsHabblet },
    });

    /** The bar's end sits just past its fill. */
    const arrange = ({ find }: TemplateWindows) => {
        find('bar_a_c')?.setWidth(fill);
        find('bar_a_r')?.setX(BAR_FILL_X + fill);
    };

    return (
        <Box layout={{ width: WIDTH, height: HEIGHT, flexShrink: 0 }}>
            <TemplateWindow
                id="habbo-friend-bar-com/bonus_rare_promo_xml"
                bindings={bindings}
                arrange={arrange}
            />
        </Box>
    );
};
