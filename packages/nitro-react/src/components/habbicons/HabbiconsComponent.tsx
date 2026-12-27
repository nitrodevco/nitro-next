/**
 * Mounts the habbicon windows (`HabbiconController`): the hub while the `habbicons` window is up,
 * and the one purchase confirmation, remounted for each new one. Nothing shows with
 * `habbicons.enabled` off.
 */
import { closeHabbiconPurchaseConfirmation } from '#base/commands';
import { useHabbiconsStore } from '#base/context/habbicons';
import { useConfigBoolean, useIsWindowVisible, useWindowActions } from '#base/context/system';
import { HabbiconPurchaseConfirmationView } from '#base/views/habbicons/HabbiconPurchaseConfirmationView';
import { HabbiconView } from '#base/views/habbicons/HabbiconView';

export const HabbiconsComponent = () => {
    const enabled = useConfigBoolean('habbicons.enabled');
    const hubVisible = useIsWindowVisible('habbicons');
    const purchase = useHabbiconsStore(x => x.purchase);
    const { hideWindow } = useWindowActions();

    if (!enabled) return null;

    return (
        <>
            {hubVisible && <HabbiconView onClose={() => hideWindow('habbicons')} />}
            {purchase && (
                <HabbiconPurchaseConfirmationView
                    key={purchase.id}
                    confirmation={purchase}
                    onClose={closeHabbiconPurchaseConfirmation}
                />
            )}
        </>
    );
};
