/**
 * Mounts the vault (`EarningsView`) while its window is up, which the `habboUI/open/vault` link
 * opens from the purse's earnings button and the "new earnings" bubble.
 */
import { useIsWindowVisible, useWindowActions } from '#base/context/system';
import { EarningsView } from '#base/views/earnings/EarningsView';

export const EarningsComponent = () => {
    const isVisible = useIsWindowVisible('earnings');
    const { hideWindow } = useWindowActions();

    if (!isVisible) return null;

    return <EarningsView onClose={() => hideWindow('earnings')} />;
};
