/**
 * Mounts the cursed dragon adoption while its window is up, which the `cursed_dragon_adoption/open`
 * link opens.
 */
import { useIsWindowVisible, useWindowActions } from '#base/context/system';
import { CursedDragonAdoptionView } from '#base/views/cursed-dragon-adoption/CursedDragonAdoptionView';

export const CursedDragonAdoptionComponent = () => {
    const isVisible = useIsWindowVisible('cursed_dragon_adoption');
    const { hideWindow } = useWindowActions();

    if (!isVisible) return null;

    return <CursedDragonAdoptionView onClose={() => hideWindow('cursed_dragon_adoption')} />;
};
