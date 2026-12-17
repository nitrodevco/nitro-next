import { useConfigData } from '#base/context/system';
import { Box, BoxLayout } from '#base/theme';
import { configReader } from '#base/utils';

import { SeasonalCurrencyIndicatorView } from './SeasonalCurrencyIndicatorView';

/**
 * The seasonal currencies under the purse - `HabboToolbar.initSeasonalCurrencyExtension`: a
 * `SeasonalCurrencyIndicatorView` per type in `seasonalcurrencyindicator.active`, and none unless
 * `seasonalcurrencyindicator.enabled`.
 */
export interface ActivityPointsViewProps {
    layout?: BoxLayout;
}

/**
 * The official hotel's `seasonalcurrencyindicator.enabled` and `.active` (its external variables,
 * September 2026), read while this hotel leaves them unset - it sets the rest of the seasonal
 * currency variables (`seasonalcurrencyindicator.currency` is 101 there too). One it does set wins.
 */
const OFFICIAL_ENABLED = true;
const OFFICIAL_ACTIVE = '101';

/**
 * `HabboToolbar.getSeasonalCurrencyTypes`: the activity point types in `seasonalcurrencyindicator.active`,
 * comma separated, trimmed, the numbers only, each once.
 */
const getSeasonalCurrencyTypes = (active: string): number[] => {
    const types: number[] = [];

    for (const part of active.split(',')) {
        const text = part.replace(/^\s+|\s+$/g, '');

        if (text === '') continue;

        const value = Number(text);

        if (isNaN(value)) continue;

        const type = Math.trunc(value);

        if (types.indexOf(type) === -1) types.push(type);
    }

    return types;
};

export const ActivityPointsView = ({ layout }: ActivityPointsViewProps) => {
    const config = useConfigData();

    const { configString, configBoolean } = configReader(config);
    const enabled = (config['seasonalcurrencyindicator.enabled'] === undefined) ? OFFICIAL_ENABLED : configBoolean('seasonalcurrencyindicator.enabled');
    const active = (config['seasonalcurrencyindicator.active'] === undefined) ? OFFICIAL_ACTIVE : configString('seasonalcurrencyindicator.active');
    const types = enabled ? getSeasonalCurrencyTypes(active) : [];

    return (
        <Box layout={{ flexDirection: 'column', alignItems: 'flex-end', width: '100%', height: '100%', ...layout }}>
            {types.map(type => (
                <SeasonalCurrencyIndicatorView
                    key={type}
                    type={type}
                />
            ))}
        </Box>
    );
};
