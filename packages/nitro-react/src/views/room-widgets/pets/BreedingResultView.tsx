import { RoomGeometryScaleType } from '@nitrodevco/nitro-api';

import { useFurnitureImageTexture } from '#base/hooks';
import { Box, TemplateBindings, TemplateWindow } from '#base/theme';

import { BREED_PREVIEW_BACKGROUND } from './breedingWindow';

/** One seed a breeding produced, or the empty place of one. */
export interface BreedingSeed {
    /** False for the owner who came away with nothing: the column stays empty. */
    present: boolean;
    /** The furni's class name, for its picture; empty when the furniture data has no entry for it. */
    className: string;
    name: string;
    rarityLevel: number;
    ownerName: string;
    hasMutation: boolean;
}

export interface BreedingResultViewProps {
    seeds: [ BreedingSeed, BreedingSeed ];
    /** When only one seed came out of it, who got it - the "sorry" wording names them. */
    luckyUser: string | undefined;
    onClose: () => void;
}

/** Each seed's `preview_image` / `preview_image2`. */
const IMAGE_WIDTH = 122;
const IMAGE_HEIGHT = 130;

/**
 * The seed's furniture at 64 scale over `breed_pets_preview_bg`, centred, cut at the box and never
 * scaled, as in Flash.
 */
const SeedPicture = ({ className }: { className: string }) => {
    const { texture, width, height } = useFurnitureImageTexture(className.length ? className : undefined, 0, 2, RoomGeometryScaleType.ZoomedIn);

    return (
        <Box layout={{ position: 'absolute', left: 0, top: 0, width: IMAGE_WIDTH, height: IMAGE_HEIGHT, overflow: 'hidden' }}>
            {texture && !!className.length && (
                <pixiSprite
                    texture={texture}
                    layout={{ position: 'absolute', left: Math.trunc((IMAGE_WIDTH - width) / 2), top: Math.trunc((IMAGE_HEIGHT - height) / 2), width, height }}
                />
            )}
        </Box>
    );
};

/** A seed nobody got leaves its column empty, keeping its width. */
const seedBindings = (seed: BreedingSeed, index: 1 | 2): TemplateBindings => {
    const list = `seed${index}_itemlist`;

    if (!seed.present) return { [list]: { items: [] } };

    return {
        [`${list}/${(index === 1) ? 'preview_image' : 'preview_image2'}`]: {
            asset: BREED_PREVIEW_BACKGROUND,
            children: <SeedPicture className={seed.className} />,
        },
        [`${list}/info_mutate${index}`]: { visible: seed.hasMutation },
    };
};

/**
 * What two bred plants produced (`BreedPetsResultView`, layout `breed_pets_result_xml`): a seed per
 * owner with its rarity, a note when one mutated, and the "sorry" wording when only one owner was
 * lucky.
 *
 * Flash also let an owner place or pick up a seed here; the seeds are in the inventory either way.
 * That row was an owner's only way to close the window besides the header button, so the close row
 * shows for everyone. Each preview draws its own seed, where Flash drew the first seed's into both.
 *
 * Not ported: placing and picking up a seed from this window.
 */
export const BreedingResultView = ({ seeds, luckyUser, onClose }: BreedingResultViewProps) => {
    const sorry = !!luckyUser;

    return (
        <TemplateWindow
            id="habbo-room-ui-com/breed_pets_result_xml"
            frame={{ id: 'breeding-result', centered: true, rememberPosition: false, onClose }}
            parameters={{
                'breedpetsresult.widget.seed1.name': { name: seeds[0].name },
                'breedpetsresult.widget.seed2.name': { name: seeds[1].name },
                'breedpetsresult.widget.seed1.description': { name: seeds[0].ownerName },
                'breedpetsresult.widget.seed2.description': { name: seeds[1].ownerName },
                'breedpetsresult.widget.seed1.raritylevel': { level: String(seeds[0].rarityLevel) },
                'breedpetsresult.widget.seed2.raritylevel': { level: String(seeds[1].rarityLevel) },
                'breedpetsresult.widget.text.sorry': { user: luckyUser ?? '' },
            }}
            bindings={{
                // The layout's caption is cut short; this is the key it means.
                description: { visible: !sorry, caption: '${breedpetsresult.widget.text}' },
                description_sorry: { visible: sorry },
                info: { visible: false },
                info_sorry: { visible: sorry },
                ...seedBindings(seeds[0], 1),
                ...seedBindings(seeds[1], 2),
                preview_buttonlist: { visible: false },
                close_button: { onPointerTap: onClose },
            }}
            arrange={({ root }) => root()?.resizeToFitContent()}
        />
    );
};
