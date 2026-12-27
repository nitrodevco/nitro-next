/** Mounts the sound settings window, opened from the settings list under the purse. */
import { useIsWindowVisible, useWindowActions } from '#base/context/system';
import { ToolbarSoundSettingsView } from '#base/views/toolbar/ToolbarSoundSettingsView';

export const ToolbarSoundSettingsComponent = () => {
    const isVisible = useIsWindowVisible('toolbar_sound_settings');
    const { hideWindow } = useWindowActions();

    if (!isVisible) return null;

    return <ToolbarSoundSettingsView onClose={() => hideWindow('toolbar_sound_settings')} />;
};
