/**
 * How tall the docked trade is: the four parts of `inventory_trading_xml` stacked with a gap, a
 * hidden one closing its gap. It is the same sum `InventoryTradingView`'s `arrange` makes, done here
 * for the inventory window, which grows before the template is laid out.
 */
import { isTradingCreditFurniPresent, isWeb3Trading, useInventoryStore } from '#base/context/inventory';
import { useConfigBoolean } from '#base/context/system';
import { useWiredTradingStore } from '#base/context/wired-trading';

/** The gap between the trade's sections. */
export const INVENTORY_TRADING_SECTION_GAP = 7;

/** The sections' heights in the layout. */
const INVENTORY_TRADING_CONTAINER_HEIGHT = 233;
const INVENTORY_TRADING_SILVER_HEIGHT = 59;
const INVENTORY_TRADING_HIGHLIGHT_HEIGHT = 28;
const INVENTORY_TRADING_BUTTONS_HEIGHT = 32;

/** The width of `inventory_trading_xml` and `subContentArea`. */
export const INVENTORY_TRADING_WIDTH = 478;

/** The wired trade's height (`inventory_trading_wired_xml`); the width is the same. */
export const INVENTORY_WIRED_TRADING_HEIGHT = 274;

/** A hidden section costs nothing, not even its gap. */
const getInventoryTradingHeight = (showSilver: boolean, showHighlight: boolean): number => {
    const sections = [
        INVENTORY_TRADING_CONTAINER_HEIGHT,
        showSilver ? INVENTORY_TRADING_SILVER_HEIGHT : 0,
        showHighlight ? INVENTORY_TRADING_HIGHLIGHT_HEIGHT : 0,
        INVENTORY_TRADING_BUTTONS_HEIGHT,
    ].filter(height => height > 0);

    return sections.reduce((total, height) => total + height, 0) + (INVENTORY_TRADING_SECTION_GAP * (sections.length - 1));
};

/** Which optional sections show, which the height depends on. */
export const useInventoryTradingSections = () => {
    const requiredSilverFee = useInventoryStore(x => x.tradingRequiredSilverFee);
    const ownUser = useInventoryStore(x => x.tradingOwnUser);
    const otherUser = useInventoryStore(x => x.tradingOtherUser);
    const warningsEnabled = useConfigBoolean('trading.warning.enabled');

    return { showSilver: isWeb3Trading(requiredSilverFee, ownUser, otherUser), showHighlight: warningsEnabled && isTradingCreditFurniPresent(ownUser, otherUser), warningsEnabled };
};

/** The minimised strip's height. */
const INVENTORY_TRADING_MINIMIZED_HEIGHT = 68;

/**
 * How much taller the inventory window is while a trade is docked; 0 when none is. A minimised trade
 * takes the strip's height, and a wired trade, which docks only without a user trade, its own.
 */
export const useInventoryTradingDockHeight = (): number => {
    const tradingActive = useInventoryStore(x => x.tradingActive);
    const tradingMinimized = useInventoryStore(x => x.tradingMinimized);
    const wiredTradeRunning = useWiredTradingStore(x => x.tradeRunning);
    const { showSilver, showHighlight } = useInventoryTradingSections();

    if (!tradingActive) return wiredTradeRunning ? INVENTORY_WIRED_TRADING_HEIGHT : 0;

    return tradingMinimized ? INVENTORY_TRADING_MINIMIZED_HEIGHT : getInventoryTradingHeight(showSilver, showHighlight);
};
