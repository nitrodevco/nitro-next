import { IBreedingPetInfo, IRarityCategoryData } from '@nitrodevco/nitro-packets';
import { useState } from 'react';

import { Template, TemplateBindings, TemplateElement, TemplateWindow, useTemplate, useViewportSize } from '#base/theme';

import { PetPortraitView } from './PetPortraitView';

/**
 * Two pets in a nest, waiting for a name for their baby (`ConfirmPetBreedingView`, layout
 * `confirm_pet_breeding_xml`): the parents, the name field and the odds of each rarity class. Save
 * and Cancel are greyed while the server checks the name; a refusal hands the field back. On a desktop
 * too low for it the part over the buttons scrolls.
 */
export interface NestBreedingViewProps {
    pet1: IBreedingPetInfo;
    pet2: IBreedingPetInfo;
    /** The odds of each rarity class, with the breeds it holds, rarest first. */
    rarityCategories: IRarityCategoryData[];
    /** The pet type the baby will be, which the breed previews are drawn as. */
    resultPetType: number;
    /** The server refused the last name; the field is editable again. */
    nameRejected: boolean;
    onBreed: (name: string) => void;
    onCancel: () => void;
}

const TEMPLATE = 'habbo-room-ui-com/confirm_pet_breeding_xml';
/** The scrollbar the code adds along the content's right edge, for the part over the buttons. */
const SCROLLBAR: TemplateElement = { tag: 'scrollbar_vertical', name: 'breeding_scroll', x: 309, y: 0, width: 9, height: 484, style: '100', vars: { scrollable: 'element_list' }, children: [] };
/** The least height left over the buttons. */
const MIN_BUTTONS_Y = 100;
/** The layout has the lists `breeds1` to `breeds4`; a class past them is not shown. */
const CATEGORY_LISTS = 4;
/** The layout of one breed of a rarity class, cloned into its `breeds<n>` list. */
const BREED_PREVIEW_TEMPLATE = 'habbo-room-ui-com/pet_breeding_pet_preview_xml';
/** The parents' `preview_image` / `preview_image2`. */
const PARENT_IMAGE_WIDTH = 140;
const PARENT_IMAGE_HEIGHT = 70;
/** `pet_breeding_pet_preview`'s bitmap. */
const BREED_PREVIEW_WIDTH = 29;
const BREED_PREVIEW_HEIGHT = 25;

/** A pet figure with only its type and breed, as the rarity rows preview it. */
const breedFigure = (petType: number, breedId: number) => `${petType} ${breedId} ffffff 0`;

/** The pet's 64-scale image centred in a transparent bitmap of the window's size. */
const parentImage = (pet: IBreedingPetInfo) => ({
    children: (
        <PetPortraitView
            figure={pet.figure}
            width={PARENT_IMAGE_WIDTH}
            height={PARENT_IMAGE_HEIGHT}
        />
    ),
});

const breedLists = (categories: readonly IRarityCategoryData[], petType: number, preview: Template | undefined): TemplateBindings => Object.fromEntries(categories.slice(0, CATEGORY_LISTS).map((category, index) => [
    `breeds${index + 1}`,
    {
        items: preview
            ? category.breeds.map(breedId => ({
                    key: `breed.${breedId}`,
                    from: preview,
                    bindings: {
                        '': {
                            children: (
                                <PetPortraitView
                                    figure={breedFigure(petType, breedId)}
                                    width={BREED_PREVIEW_WIDTH}
                                    height={BREED_PREVIEW_HEIGHT}
                                />
                            ),
                        },
                    },
                }))
            : [],
    },
]));

export const NestBreedingView = ({ pet1, pet2, rarityCategories, resultPetType, nameRejected, onBreed, onCancel }: NestBreedingViewProps) => {
    const contentTop = useTemplate(TEMPLATE)?.elements[0]?.margins?.[1] ?? 0;
    const preview = useTemplate(BREED_PREVIEW_TEMPLATE);
    const desktop = useViewportSize();
    const [ name, setName ] = useState('');
    const [ sent, setSent ] = useState(false);

    // A refusal from the server hands the field back.
    const locked = sent && !nameRejected;

    return (
        <TemplateWindow
            id={TEMPLATE}
            frame={{ id: 'nest-breeding', centered: true, keepFullHeightVisible: true, rememberPosition: false, onClose: onCancel }}
            parameters={{
                'breedpets.widget.pet1.name': { name: pet1.name },
                'breedpets.widget.pet2.name': { name: pet2.name },
                'breedpets.widget.pet1.description': { name: pet1.owner },
                'breedpets.widget.pet2.description': { name: pet2.owner },
                'breedpets.widget.pet1.level': { level: String(pet1.level) },
                'breedpets.widget.pet2.level': { level: String(pet2.level) },
                ...Object.fromEntries(rarityCategories.map((category, index) => [ `breedpets.confirmation.widget.raritycategory.${index + 1}`, { percent: String(category.chance) } ])),
            }}
            bindings={{
                '': { added: [ { key: 'breeding_scroll', from: SCROLLBAR } ] },
                preview_image: parentImage(pet1),
                preview_image2: parentImage(pet2),
                'puppy.name.input': { caption: name, onChange: setName },
                ...breedLists(rarityCategories, resultPetType, preview),
                save_button: {
                    disabled: locked,
                    onPointerTap: () => {
                        if (locked) return;

                        setSent(true);
                        onBreed(name);
                    },
                },
                cancel_button: { disabled: locked, onPointerTap: () => !locked && onCancel() },
            }}
            arrange={({ root, find }) => {
                const list = find('element_list');
                const buttons = find('button_list');
                const scrollbar = find('breeding_scroll');

                if (list && buttons && scrollbar) {
                    buttons.setY(Math.min(buttons.y, Math.max(MIN_BUTTONS_Y, desktop.height - contentTop - buttons.height)));
                    list.setHeight(Math.min(list.scrollableRegion.height, buttons.y - list.y - list.getSpacing()));
                    scrollbar.setHeight(list.height);
                    scrollbar.visible = list.scrollableRegion.height > list.height;
                }

                root()?.resizeToFitContent();
            }}
        />
    );
};
