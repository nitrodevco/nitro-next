/**
 * Mounts the inventory window (`InventoryView`) while it is open, and three things that do not
 * depend on it: the marketplace's selling window, which stays up whether the inventory is open or
 * not, the trade's name-scam warning, which the trade opening raises, and the pet holiday
 * confirmation, a modal dialog that outlives the window.
 *
 * The mount stays put while the window is hidden, which lets it hear the placement it hid itself for
 * finish (`onObjectPlaced`) and bring the window back.
 */
import { useIsWindowVisible } from '#base/context/system';
import { useRoomInventoryPlacementHandler } from '#base/hooks';
import { InventoryPetHolidayConfirmView } from '#base/views/inventory/InventoryPetHolidayConfirmView';
import { InventoryView } from '#base/views/inventory/InventoryView';
import { InventoryMarketplaceView } from '#base/views/inventory/marketplace/InventoryMarketplaceView';
import { InventoryTradingNameScamWarningView } from '#base/views/inventory/trading/InventoryTradingNameScamWarningView';

export const InventoryComponent = () => {
    const isVisible = useIsWindowVisible('inventory');

    useRoomInventoryPlacementHandler();

    return (
        <>
            {isVisible && <InventoryView />}
            <InventoryMarketplaceView />
            <InventoryTradingNameScamWarningView />
            <InventoryPetHolidayConfirmView />
        </>
    );
};
