/** Mounts the sandbox self donation tool, which a `selfdonation/open` link opens on a sandbox hotel. */
import { useIsWindowVisible, useWindowActions } from '#base/context/system';
import { WiredSelfDonationView } from '#base/views/wired-trading/self-donation/WiredSelfDonationView';

export const WiredSelfDonationComponent = () => {
    const isVisible = useIsWindowVisible('wired_self_donation');
    const { hideWindow } = useWindowActions();

    if (!isVisible) return null;

    return <WiredSelfDonationView onClose={() => hideWindow('wired_self_donation')} />;
};
