/** Mounts the word filter window, opened from the settings list under the purse. */
import { useIsWindowVisible, useWindowActions } from '#base/context/system';
import { ToolbarWordFilterView } from '#base/views/toolbar/ToolbarWordFilterView';

export const ToolbarWordFilterComponent = () => {
    const isVisible = useIsWindowVisible('toolbar_word_filter');
    const { hideWindow } = useWindowActions();

    if (!isVisible) return null;

    return <ToolbarWordFilterView onClose={() => hideWindow('toolbar_word_filter')} />;
};
