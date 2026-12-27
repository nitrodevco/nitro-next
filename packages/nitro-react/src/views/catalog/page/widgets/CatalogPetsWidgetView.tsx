import { useEffect, useState } from 'react';

import { getSellablePetPalettes } from '#base/commands';
import { CatalogSellablePetPalette, CatalogWidgetEventEnum, getCatalogPageText, PetImageRequest, useCatalogStore, useCatalogStoreApi } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigData, useTranslation, useWindowActions } from '#base/context/system';
import { useCatalogWidgetEvent, usePetImageTexture } from '#base/hooks';
import { ThemeImage, useTemplateLibrary } from '#base/theme';
import { CATALOG_NEW_PETS_FIRST_TYPE, getPetPurchaseParameter, getPetRaceLocalizationKey, getPetTypeIndexFromProduct, parseSellablePetPalettes, PET_AVAILABLE_COLORS } from '#base/utils';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CATALOG_LIBRARY } from '../catalogTemplates';
import { useCatalogWidgetView } from '../catalogWidgetView';
import { priceBoxItem } from './catalogPrice';
import { usePetNamePurchase } from './usePetNamePurchase';

const PET_IMAGE_DIRECTION = 90;

/** White, for a colour index past the table. */
const DEFAULT_PET_COLOR = 0xffffff;

/**
 * The older pets' page widget (`petsWidget` in `layout_pets`), for pet types 0-7. A page whose first
 * offer is a newer pet is `NewPetsCatalogWidget`'s, and this one takes its container off the page
 * (`removed`).
 *
 * The page sells one pet: the user picks a breed (listed only when there is more than one), a colour
 * from the fixed per-type table `PET_AVAILABLE_COLORS`, and a name. The colour grid's container is
 * `blend="0"`, which draws into its parent's context, so only its own face is faded and the swatches
 * show.
 *
 * Buying goes through name approval, so the buy button is taken over; the purchase's extra parameter
 * is `name \n paletteId \n RRGGBB`. When the pet's library has loaded, `WIDGETS_INITIALIZED` runs
 * again, as in Flash.
 *
 * `ctlg_teaserimg_1` is also a page image slot: once the pet is drawn, the page's picture is not.
 * The page's texts are set here too, as the layout has a second set in `newPetsWidget`.
 */
export const CatalogPetsWidgetView = ({ page }: CatalogWidgetProps) => {
    const firstOffer = page.offers[0];
    const productCode = firstOffer?.localizationId ?? '';
    const petType = firstOffer ? getPetTypeIndexFromProduct(productCode) : -1;
    const initialised = !!firstOffer && (petType < CATALOG_NEW_PETS_FIRST_TYPE);
    const cachedPalettes = useCatalogStore(x => x.sellablePetPalettes[productCode]);
    const [ availablePalettes, setAvailablePalettes ] = useState<CatalogSellablePetPalette[] | undefined>(() => parseSellablePetPalettes(cachedPalettes, petType));
    const [ paletteIndex, setPaletteIndex ] = useState(0);
    const [ colourIndex, setColourIndex ] = useState(0);
    const [ name, setName ] = useState('');
    const [ imageRequest, setImageRequest ] = useState<PetImageRequest | undefined>(undefined);
    const [ priceShown, setPriceShown ] = useState(false);
    const store = useCatalogStoreApi();
    const { send } = useWebSocketContext();
    const { showAlert } = useWindowActions();
    const t = useTranslation();
    const templates = useTemplateLibrary(CATALOG_LIBRARY);
    const config = useConfigData();
    const availableColors = PET_AVAILABLE_COLORS[petType] ?? [];

    /** The pet image request for these picks, or `undefined` when there is no palette to draw. */
    const getPetImageRequest = (palettes: CatalogSellablePetPalette[] | undefined, palette: number, colour: number): PetImageRequest | undefined => {
        if (!palettes || (palette >= palettes.length)) return undefined;

        const color = ((colour >= 0) && (colour < availableColors.length)) ? availableColors[colour] : DEFAULT_PET_COLOR;

        return { typeId: petType, paletteId: palettes[palette].paletteId, color, direction: PET_IMAGE_DIRECTION };
    };

    /** Redraws the pet and shows the price box. A failed render keeps the last pet. */
    const updateImage = (palettes: CatalogSellablePetPalette[] | undefined, palette: number, colour: number) => {
        if (!firstOffer || (palette < 0)) return;

        const request = getPetImageRequest(palettes, palette, colour);

        if (request) setImageRequest(request);

        setPriceShown(true);
    };

    /** The extra parameter, or '' when there is no name, with the empty name alert. */
    const getPurchaseParameters = (): string => {
        if (!name.length) {
            showAlert(t('catalog.alert.purchaseerror.title'), t('catalog.alert.petname.empty'));

            return '';
        }

        if (!availablePalettes || (paletteIndex >= availablePalettes.length)) return '';

        if (colourIndex >= availableColors.length) return '';

        return getPetPurchaseParameter(name, availablePalettes[paletteIndex].paletteId, availableColors[colourIndex]);
    };

    const { overridePurchase } = usePetNamePurchase(page, {
        initialised,
        name,
        offer: firstOffer,
        getPurchaseParameters,
        getPetImageRequest: () => getPetImageRequest(availablePalettes, paletteIndex, colourIndex),
    });

    const onWidgetsInitialized = () => {
        overridePurchase();

        if (firstOffer) page.events.dispatchEvent({ type: CatalogWidgetEventEnum.SELECT_PRODUCT, offer: firstOffer });

        page.events.dispatchEvent({ type: CatalogWidgetEventEnum.COLOUR_ARRAY, colours: availableColors.slice(), backgroundAssetName: 'ctlg_clr_27x22_1', colourAssetName: 'ctlg_clr_27x22_2', chosenColourAssetName: 'ctlg_clr_27x22_3', index: 0 });
    };

    const petTexture = usePetImageTexture(imageRequest, () => onWidgetsInitialized());

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.SELECT_PRODUCT, () => {
        if (initialised) updateImage(availablePalettes, paletteIndex, colourIndex);
    });

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.COLOUR_INDEX, (event) => {
        if (!initialised) return;

        let index = event.index;

        if ((index < 0) || (index > availableColors.length)) index = 0;

        setColourIndex(index);
        updateImage(availablePalettes, paletteIndex, index);
    });

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.WIDGETS_INITIALIZED, () => {
        if (initialised) onWidgetsInitialized();
    });

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.SELLABLE_PET_PALETTES, (event) => {
        if (!initialised || (event.productCode !== productCode)) return;

        const palettes = parseSellablePetPalettes(event.sellablePalettes, petType);

        setAvailablePalettes(palettes);
        setPaletteIndex(0);
        updateImage(palettes, 0, colourIndex);
    });

    // A product the catalogue has no palettes for is asked about.
    useEffect(() => {
        if (initialised && !cachedPalettes) getSellablePetPalettes(send, store, productCode);
    }, [ page ]);

    // The breeds by name, listed only when there is a choice.
    const breeds = (availablePalettes ?? []).map(palette => t(getPetRaceLocalizationKey(petType, palette.breedId), getPetRaceLocalizationKey(petType, palette.breedId)));

    const selectBreed = (index: number) => {
        if (!availablePalettes || (index >= availablePalettes.length)) return;

        setPaletteIndex(index);
        updateImage(availablePalettes, index, colourIndex);
    };

    const priceBox = (templates && priceShown && firstOffer)
        ? priceBoxItem(templates, firstOffer, { config, builder: page.isBuilderPage, placement: { reference: 'ctlg_teaserimg_1', dx: -6, top: false, dy: 6 } })
        : undefined;
    const pageText = (elementName: string) => {
        const text = getCatalogPageText(page, elementName);

        return (text === undefined) ? {} : { caption: text };
    };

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
                                        bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center', zoomX: 2, zoomY: 2 }}
                                        layout={{ position: 'absolute', left: 0, width: 360, top: 0, height: 240 }}
                                    />
                                ),
                            }
                        : {},
                    ctlg_text_1: pageText('ctlg_text_1'),
                    ctlg_text_2: pageText('ctlg_text_2'),
                    ctlg_text_3: pageText('ctlg_text_3'),
                    type_drop_menu: {
                        visible: !availablePalettes || (breeds.length > 1),
                        options: breeds,
                        selection: paletteIndex,
                        onSelect: selectBreed,
                    },
                    name_input_text: { caption: name, onChange: setName },
                },
            }
        : { bindings: {}, removed: true });

    return null;
};
