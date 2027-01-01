import { configReader } from './configReader';

/**
 * The activity point type a page that takes the seasonal currency as credits shows its credits in.
 * `config` is the hotel's variables.
 */
export const getSeasonalCurrencyActivityPointType = (config: Record<string, unknown>): number => {
    const value = config['seasonalcurrencyindicator.currency'];
    const type = parseInt(((typeof value === 'string') || (typeof value === 'number')) ? String(value) : '');

    return isNaN(type) ? 1 : type;
};

/**
 * The catalogue page a seasonal currency's purse indicator opens: its own
 * `seasonalcurrency.<id>.page`, or the one all of them share. Empty opens the catalogue on no page.
 */
export const getSeasonalCurrencyPage = (config: Record<string, unknown>, type: number): string => {
    const { configString } = configReader(config);
    const currency = configString(`seasonalcurrency.id.${type}`);
    const page = currency && configString(`seasonalcurrency.${currency}.page`).trim();

    return page || configString('seasonalcurrencyindicator.page');
};
