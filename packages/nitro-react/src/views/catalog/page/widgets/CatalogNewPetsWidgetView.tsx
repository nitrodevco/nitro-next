import { IPetCustomPart } from '@nitrodevco/nitro-api';
import { GetRoomContentLoader } from '@nitrodevco/nitro-renderer';
import { useEffect, useState } from 'react';

import { getSellablePetPalettes } from '#base/commands';
import { CatalogSellablePetPalette, CatalogWidgetEventEnum, getCatalogPageText, PetImageRequest, useCatalogStore, useCatalogStoreApi } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigData, useTranslation, useWindowActions } from '#base/context/system';
import { useCatalogWidgetEvent, usePetImageTexture } from '#base/hooks';
import { ThemeImage, useTemplateLibrary } from '#base/theme';
import { CATALOG_NEW_PETS_FIRST_TYPE, getPetPurchaseParameter, getPetRaceLocalizationKey, getPetTypeIndexFromProduct, parseSellablePetPalettes } from '#base/utils';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CATALOG_LIBRARY } from '../catalogTemplates';
import { useCatalogWidgetView } from '../catalogWidgetView';
import { priceBoxItem } from './catalogPrice';
import { usePetNamePurchase } from './usePetNamePurchase';

/** At most this many palettes get a swatch in the colour grid. */
const MAX_PALETTES = 20;

/** Pets drawn at their own size, facing 90 degrees; the rest are doubled and face 135. */
const NORMAL_SIZE_PETS: readonly number[] = [ 15 ];

/** The colour the newer pets are drawn and bought in - they take theirs from the palette. */
const PET_COLOR = 0xffffff;

/** The horse, whose mane and tail are drawn in their master palettes. */
const PET_TYPE_HORSE = 15;

/**
 * The newer pets' page widget (`newPetsWidget` in `layout_pets`), for pet types 8 and up. A page
 * whose first offer is an older pet is `PetsCatalogWidget`'s, and this one takes its container off
 * the page (`removed`).
 *
 * The page sells its first offer, and a swatch picks the breed, one of the product's sellable
 * palettes. The room engine only knows a pet's colours once its library has loaded, so
 * `WIDGETS_INITIALIZED` runs again then, which fills the colour grid on a first visit.
 *
 * Buying goes through name approval, so the buy button is taken over; the purchase's extra parameter
 * is `name \n paletteId \n FFFFFF`. The page's texts are set here too, as the layout's first set of
 * them is `petsWidget`'s.
 */
export const CatalogNewPetsWidgetView = ({ page }: CatalogWidgetProps) => {
    const firstOffer = page.offers[0];
    const productCode = firstOffer?.localizationId ?? '';
    const petType = firstOffer ? getPetTypeIndexFromProduct(productCode) : -1;
    const initialised = !!firstOffer && (petType >= CATALOG_NEW_PETS_FIRST_TYPE);
    const cachedPalettes = useCatalogStore(x => x.sellablePetPalettes[productCode]);
    const [ availablePalettes, setAvailablePalettes ] = useState<CatalogSellablePetPalette[] | undefined>(() => parseSellablePetPalettes(cachedPalettes, petType));
    const [ paletteIndex, setPaletteIndex ] = useState(() => ((availablePalettes && availablePalettes.length) ? 0 : -1));
    const [ name, setName ] = useState('');
    const [ imageRequest, setImageRequest ] = useState<PetImageRequest | undefined>(undefined);
    const [ breedText, setBreedText ] = useState<string | undefined>(undefined);
    const [ priceShown, setPriceShown ] = useState(false);
    const store = useCatalogStoreApi();
    const { send } = useWebSocketContext();
    const { showAlert } = useWindowActions();
    const t = useTranslation();
    const templates = useTemplateLibrary(CATALOG_LIBRARY);
    const config = useConfigData();
    const normalSize = NORMAL_SIZE_PETS.includes(petType);

    /** The palette's pet, the horse with its default mane and tail. */
    const getPetImageRequest = (palettes: CatalogSellablePetPalette[] | undefined, palette: number): PetImageRequest | undefined => {
        if (!palettes || (palette < 0) || (palette >= palettes.length)) return undefined;

        const loader = GetRoomContentLoader();
        const customParts: IPetCustomPart[] = [];

        if (petType === PET_TYPE_HORSE) {
            const hair = loader.getPetDefaultPalette(petType, 'hair');
            const tail = loader.getPetDefaultPalette(petType, 'tail');

            customParts.push({ layerId: loader.getPetLayerIdForTag(petType, 'hair'), partId: -1, paletteId: hair ? hair.id : -1 });
            customParts.push({ layerId: loader.getPetLayerIdForTag(petType, 'tail'), partId: -1, paletteId: tail ? tail.id : -1 });
        }

        return { typeId: petType, paletteId: palettes[palette].paletteId, color: PET_COLOR, direction: normalSize ? 90 : 135, customParts };
    };

    /** The palette's breed name. */
    const getPetLocalization = (palettes: CatalogSellablePetPalette[] | undefined, palette: number) => {
        if (!palettes || (palette < 0) || (palette >= palettes.length)) return '';

        const key = getPetRaceLocalizationKey(petType, palettes[palette].breedId);

        return t(key, key);
    };

    /** Redraws the pet, the price box and the breed name. A failed render keeps the last pet. */
    const updateImage = (palettes: CatalogSellablePetPalette[] | undefined, palette: number) => {
        if (!firstOffer || (palette < 0)) return;

        const request = getPetImageRequest(palettes, palette);

        if (request) setImageRequest(request);

        setPriceShown(true);
        setBreedText(getPetLocalization(palettes, palette));
    };

    /** One swatch per palette the engine knows the colours of. */
    const initializePaletteSelection = (palettes: CatalogSellablePetPalette[] | undefined) => {
        if (!palettes) return;

        const colours: number[][] = [];

        for (const palette of palettes.slice(0, MAX_PALETTES)) {
            const color = GetRoomContentLoader().getPetColorResult(petType, palette.paletteId);

            if (!color) continue;

            colours.push((color.primaryColor === color.secondaryColor) ? [ color.primaryColor ] : [ color.primaryColor, color.secondaryColor ]);
        }

        page.events.dispatchEvent({ type: CatalogWidgetEventEnum.MULTI_COLOUR_ARRAY, colours, backgroundAssetName: 'ctlg_clr_27x22_1', colourAssetName: 'ctlg_clr_27x22_2', chosenColourAssetName: 'ctlg_clr_27x22_3' });
    };

    /** An index past the list is the first palette. */
    const selectedPalette = (palettes: CatalogSellablePetPalette[] | undefined, index: number) => {
        if (!palettes || !palettes.length) return;

        const palette = ((index < 0) || (index > palettes.length)) ? 0 : index;

        setPaletteIndex(palette);
        updateImage(palettes, palette);
    };

    /** The extra parameter, or '' when there is no name, with the empty name alert. */
    const getPurchaseParameters = (): string => {
        if (!name.length) {
            showAlert(t('catalog.alert.purchaseerror.title'), t('catalog.alert.petname.empty'));

            return '';
        }

        if (!availablePalettes || (paletteIndex < 0) || (paletteIndex >= availablePalettes.length)) return '';

        return getPetPurchaseParameter(name, availablePalettes[paletteIndex].paletteId, PET_COLOR);
    };

    const { overridePurchase } = usePetNamePurchase(page, {
        initialised,
        name,
        offer: firstOffer,
        getPurchaseParameters,
        getPetImageRequest: () => getPetImageRequest(availablePalettes, paletteIndex),
    });

    const onWidgetsInitialized = () => {
        overridePurchase();

        if (firstOffer) page.events.dispatchEvent({ type: CatalogWidgetEventEnum.SELECT_PRODUCT, offer: firstOffer });

        initializePaletteSelection(availablePalettes);
    };

    const petTexture = usePetImageTexture(imageRequest, () => onWidgetsInitialized());

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.SELECT_PRODUCT, () => {
        if (initialised) updateImage(availablePalettes, paletteIndex);
    });

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.COLOUR_INDEX, (event) => {
        if (initialised) selectedPalette(availablePalettes, event.index);
    });

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.WIDGETS_INITIALIZED, () => {
        if (initialised) onWidgetsInitialized();
    });

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.SELLABLE_PET_PALETTES, (event) => {
        if (!initialised || (event.productCode !== productCode)) return;

        const palettes = parseSellablePetPalettes(event.sellablePalettes, petType);

        setAvailablePalettes(palettes);
        initializePaletteSelection(palettes);
        selectedPalette(palettes, 0);
        updateImage(palettes, (palettes && palettes.length) ? 0 : paletteIndex);
    });

    // A product the catalogue has no palettes for is asked about.
    useEffect(() => {
        if (initialised && !cachedPalettes) getSellablePetPalettes(send, store, productCode);
    }, [ page ]);

    const priceBox = (templates && priceShown && firstOffer)
        ? priceBoxItem(templates, firstOffer, { config, builder: page.isBuilderPage, placement: { reference: 'ctlg_teaserimg_1', dx: -6, top: false, dy: 6 } })
        : undefined;
    const pageText = (elementName: string) => {
        const text = getCatalogPageText(page, elementName);

        return (text === undefined) ? {} : { caption: text };
    };
    const zoom = normalSize ? 1 : 2;

    useCatalogWidgetView(initialised
        ? {
                bindings: {
                    '': { added: priceBox ? [ priceBox ] : [] },
                    ctlg_teaserimg_1: petTexture
                        ? {
                                asset: '',
                                children: (
                                    <ThemeImage
                                        texture={petTexture}
                                        bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center', zoomX: zoom, zoomY: zoom }}
                                        layout={{ position: 'absolute', left: 0, width: 360, top: 0, height: 240 }}
                                    />
                                ),
                            }
                        : {},
                    pet_breed_text: (breedText === undefined) ? {} : { caption: breedText },
                    ctlg_text_2: pageText('ctlg_text_2'),
                    ctlg_text_3: pageText('ctlg_text_3'),
                    name_input_text: { caption: name, onChange: setName },
                },
            }
        : { bindings: {}, removed: true });

    return null;
};
