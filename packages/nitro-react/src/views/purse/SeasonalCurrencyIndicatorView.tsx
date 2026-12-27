import { useEffect, useRef, useState } from 'react';

import { useConfigData, useTranslation, useWindowActions } from '#base/context/system';
import { useUserStore } from '#base/context/user';
import { Box, TemplateWindow, TemplateWindows, themeIconFrame } from '#base/theme';
import { configReader, getCurrencyIconStyle } from '#base/utils';

/**
 * One seasonal currency under the purse (`SeasonalCurrencyIndicator`,
 * `purse_indicator_seasonal_xml`). Its colours are the presets of `seasonalcurrency.<id>.color`,
 * `id` being `seasonalcurrency.id.<type>`.
 *
 * A changed balance slides an overlay with the difference along the bar, while the amount counts to
 * the new balance over the second half. A click opens the catalogue page
 * `seasonalcurrencyindicator.page`, which this hotel does not set, so the catalogue opens on no
 * page.
 */
export interface SeasonalCurrencyIndicatorViewProps {
    /** The activity point type it shows. */
    type: number;
}

/** The `BGCOLOR` border while the pointer is over it, and after. */
const BG_COLOR_LIGHT = 0xff79756d;
const BG_COLOR_DARK = 0xff55534e;

/** `#rrggbb` (or bare hex) as `0xFFRRGGBB`, the alpha a border's tint needs; 0 for none. */
const hexColor = (hex: string): number => {
    const value = parseInt(hex.replace(/^#/, ''), 16);

    return Number.isNaN(value) ? 0 : ((0xff000000 | value) >>> 0);
};

/** The overlay animation's timer in milliseconds, and how far through the animation each tick goes. */
const OVERLAY_TICK_MS = 40;
const OVERLAY_TICK = 0.025;

/** A balance change while its animation runs. */
interface BalanceChange {
    from: number;
    to: number;
    phase: number;
}

const lerp = (fraction: number, from: number, to: number) => from + ((to - from) * fraction);

/** The change running since the balance last changed; none for the first one the server sends. */
const useBalanceChange = (balance: number | undefined): BalanceChange | null => {
    const previous = useRef(balance);
    const [ change, setChange ] = useState<BalanceChange | null>(null);

    useEffect(() => {
        const from = previous.current;

        previous.current = balance;

        if ((from === undefined) || (balance === undefined) || (from === balance)) return;

        let phase = 0;

        setChange({ from, to: balance, phase });

        const timer = setInterval(() => {
            phase += OVERLAY_TICK;

            if (phase < 1) {
                setChange({ from, to: balance, phase });

                return;
            }

            clearInterval(timer);
            setChange(null);
        }, OVERLAY_TICK_MS);

        return () => clearInterval(timer);
    }, [ balance ]);

    return change;
};

export const SeasonalCurrencyIndicatorView = ({ type }: SeasonalCurrencyIndicatorViewProps) => {
    const balance = useUserStore(x => x.activityPoints[type]);
    const change = useBalanceChange(balance);
    const config = useConfigData();
    const { showWindow } = useWindowActions();
    const t = useTranslation();
    // Unset, the border keeps the template's colour until the pointer first passes over.
    const [ bgColor, setBgColor ] = useState<number | undefined>(undefined);

    const { configString } = configReader(config);
    const nameKey = configString(`activitypoint.name.${type}`);
    const color = configString(`seasonalcurrency.${configString(`seasonalcurrency.id.${type}`)}.color`);
    const border = configString(`seasonalcurrency.preset.${color}.border`);
    // This hotel sets no `.font` presets; the official one's equal their `.border`s.
    const font = configString(`seasonalcurrency.preset.${color}.font`) || border;
    const iconStyle = String(getCurrencyIconStyle(type, config, true));

    // The balance counts over the second half; the overlay eases along the whole way.
    const amount = change ? Math.trunc(lerp(Math.max(0, (change.phase * 2) - 1), change.from, change.to)) : (balance ?? 0);
    const overlayProgress = change ? ((Math.pow(change.phase - 0.5, 3) * 4) + 0.5) : 0;

    // The icon takes its style's size and stays centred where the layout's 23x23 box was
    // (`on_resize_align`).
    const arrange = ({ find, root }: TemplateWindows) => {
        const overlay = change && find('change_overlay');

        if (overlay) overlay.setX(Math.trunc(lerp(overlayProgress, 0, (root()?.width ?? 0) - overlay.width)));

        const icon = find('seasonal_icon');
        const frame = themeIconFrame(iconStyle);

        if (!icon || !frame) return;

        icon.setWidth(frame.width);
        icon.setHeight(frame.height);
    };

    return (
        <Box layout={{ flexShrink: 0 }}>
            <TemplateWindow
                id="habbo-toolbar-com/purse_indicator_seasonal_xml"
                bindings={{
                    '': {
                        onPointerOver: () => setBgColor(BG_COLOR_LIGHT),
                        onPointerOut: () => setBgColor(BG_COLOR_DARK),
                        onPointerTap: () => showWindow('catalog', { pageName: configString('seasonalcurrencyindicator.page') }),
                    },
                    ...(bgColor !== undefined ? { '#BGCOLOR': { color: bgColor } } : {}),
                    seasonal_icon: { style: iconStyle },
                    seasonal_name: { caption: t(nameKey, nameKey), ...(font ? { color: hexColor(font) & 0xffffff } : {}) },
                    seasonal_bg: border ? { color: hexColor(border) } : {},
                    amount: { caption: (amount !== 0) ? String(amount) : t('purse.snowflakes.zero.amount.text', 'Info'), underline: amount === 0 },
                    change_overlay: { visible: !!change, alpha: 1 - (Math.abs(0.5 - overlayProgress) * 2), ...(border ? { color: hexColor(border) } : {}) },
                    ...(change ? { change: { caption: `${(change.to > change.from) ? '+' : ''}${change.to - change.from}` } } : {}),
                }}
                arrange={arrange}
            />
        </Box>
    );
};
