import { TemplateBindings, TemplateWindow } from '#base/theme';

import { useButtonMenu, useMinimizedMenu } from '../object-menu/useButtonMenu';

/**
 * The bubble offering to breed with one plant (`BreedPetView`, layout `breed_pet_menu`). Minimizing
 * collapses it, as the avatar menus do.
 */
export interface PetBreedMenuViewProps {
    /** The partner plant this bubble floats over. */
    name: string;
    onBreed: () => void;
}

export const PetBreedMenuView = ({ name, onBreed }: PetBreedMenuViewProps) => {
    const { showButton } = useButtonMenu();
    const { minimizedView, bindings: minimizeBindings } = useMinimizedMenu();

    if (minimizedView) return minimizedView;

    const bindings: TemplateBindings = {
        ...minimizeBindings,
        name: { caption: name, setCaptionAfterBuild: true },
    };

    showButton(bindings, 'breed', onBreed);

    return (
        <TemplateWindow
            id="habbo-room-ui-com/breed_pet_menu"
            bindings={bindings}
        />
    );
};
