import { FurnitureSpecialType, FurnitureTypeEnum, IPurchasableOffer, RoomGeometryScaleType } from '@nitrodevco/nitro-api';
import { TemplateItem } from '@nitrodevco/nitro-theme';
import { useEffect, useState } from 'react';

import { playSongDiskPreview, requestOfficialSongId, requestSongInfoWithoutSamples, stopSongDiskPreview } from '#base/commands';
import { CatalogWidgetEventEnum, useCatalogStore } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useSoundStore } from '#base/context/sound';
import { useBadgeImageUrl, useConfigData, useSystemStore, useTranslation } from '#base/context/system';
import { useCatalogWidgetEvent, useFurnitureImageTexture } from '#base/hooks';
import { ThemeImage, useTemplateLibrary } from '#base/theme';
import { getOfferProduct, getOfferTranslatedName, twoDigits } from '#base/utils';

import { CatalogWidgetProps } from '../CatalogPageRegistry';
import { CATALOG_LIBRARY } from '../catalogTemplates';
import { useCatalogWidgetView } from '../catalogWidgetView';
import { priceBoxItem } from './catalogPrice';
import { productExtraItem } from './catalogProductExtra';
import { useProductQuantityWidgets } from './useProductQuantityWidgets';

const PREVIEW_DIRECTION = 90;

/**
 * The song disk page's product view (`SongDiskProductViewCatalogWidget`), with the song's length and
 * a `listen` button.
 *
 * A wallpaper, floor or landscape leaves the bitmap empty. Until the first product the bitmap shows
 * the page's second image.
 *
 * A product's extra parameter is a song id, or, when it does not read as one, an official song's
 * code, whose id is asked for. The play container stays once shown. No song info is requested for an
 * id below 1, which names no song.
 *
 * Not ported: the product view's stuff data override, which no widget of this page sends.
 */
export const CatalogSongDiskProductViewWidgetView = ({ page }: CatalogWidgetProps) => {
    const [ offer, setOffer ] = useState<IPurchasableOffer | undefined>(undefined);
    const [ songId, setSongId ] = useState(-1);
    const [ officialSongId, setOfficialSongId ] = useState('');
    const [ playPreviewVisible, setPlayPreviewVisible ] = useState(false);
    const [ showPrice, setShowPrice ] = useState(true);
    const applyQuantityWidgets = useProductQuantityWidgets(page);
    const templates = useTemplateLibrary(CATALOG_LIBRARY);
    const config = useConfigData();
    const badgeUrl = useBadgeImageUrl();
    const officialSongIds = useCatalogStore(x => x.officialSongIds);
    const songInfoById = useSoundStore(x => x.songInfoById);
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const product = offer ? getOfferProduct(offer) : undefined;
    // The furni's name in the active language comes first.
    const translatedName = useSystemStore(x => (offer ? getOfferTranslatedName(offer, product, x) : undefined));

    // The answer for the official code asked for is the song.
    const currentSongId = ((songId === 0) && (officialSongIds[officialSongId] !== undefined)) ? officialSongIds[officialSongId] : songId;
    const song = songInfoById[currentSongId];
    const songLength = song ? Math.trunc(song.length / 1000) : -1;

    const isStillImage = !!product && ((product.productType === FurnitureTypeEnum.Floor) || ((product.productType === FurnitureTypeEnum.Wall) && (product.furnitureData?.specialType !== FurnitureSpecialType.WallPaper) && (product.furnitureData?.specialType !== FurnitureSpecialType.Floor) && (product.furnitureData?.specialType !== FurnitureSpecialType.Landscape)));

    const { texture } = useFurnitureImageTexture(
        isStillImage ? product.furnitureData?.className : undefined,
        product?.furnitureData?.colorIndex,
        PREVIEW_DIRECTION,
        RoomGeometryScaleType.ZoomedIn,
        product ? parseInt(product.extraParam) : undefined,
    );

    useCatalogWidgetEvent(page, CatalogWidgetEventEnum.SELECT_PRODUCT, (event) => {
        const selected = event.offer;
        const selectedProduct = getOfferProduct(selected);

        setOffer(selected);

        setShowPrice(!applyQuantityWidgets(selected));

        const extraParam = selectedProduct?.extraParam ?? '';

        if (!extraParam.length) {
            setSongId(-1);

            return;
        }

        const parsed = parseInt(extraParam);
        const nextSongId = isNaN(parsed) ? 0 : parsed;

        setSongId(nextSongId);

        if (nextSongId === 0) {
            setOfficialSongId(extraParam);
            requestOfficialSongId(send, extraParam);
        }

        setPlayPreviewVisible(true);
    });

    // A song the cache does not know is asked for.
    useEffect(() => {
        if ((currentSongId < 1) || song) return;

        requestSongInfoWithoutSamples(currentSongId);
    }, [ currentSongId ]);

    // The preview stops with the page.
    useEffect(() => () => stopSongDiskPreview(), []);

    const lengthCaption = !offer
        ? '00:00'
        : ((songLength >= 0) ? t('catalog.song.length', '', { min: String(Math.trunc(songLength / 60)), sec: twoDigits(songLength % 60) }) : '');

    const added: TemplateItem[] = [];

    if (templates && offer && showPrice) {
        const box = priceBoxItem(templates, offer, { config, seasonal: page.acceptSeasonCurrencyAsCredits, combo: page.acceptSeasonCurrencyAsCredits, builder: page.isBuilderPage, placement: { reference: 'ctlg_teaserimg_1', dx: -6, top: false, dy: 6 } });

        if (box) added.push(box);
    }

    const extra = (templates && offer) ? productExtraItem(templates, offer, badgeUrl) : undefined;

    if (extra) added.push(extra);

    // A page with no offers leaves the container as the layout has it.
    useCatalogWidgetView(page.offers.length
        ? {
                bindings: {
                    '': { added },
                    // The still image, or the page's image until the first product.
                    ctlg_teaserimg_1: offer
                        ? {
                                asset: '',
                                children: (isStillImage && texture) && (
                                    <ThemeImage
                                        texture={texture}
                                        bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center' }}
                                        layout={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}
                                    />
                                ),
                            }
                        : {},
                    ctlg_product_name: { caption: offer ? (translatedName ?? product?.productData?.name ?? t(offer.localizationId)) : '', color: 0x000000 },
                    ctlg_description: { caption: offer ? (product?.productData?.description ?? '') : '', color: 0x000000 },
                    ctlg_song_length: { caption: lengthCaption },
                    playPreviewContainer: { visible: playPreviewVisible },
                    listen: { disabled: songLength < 0, onPointerTap: () => playSongDiskPreview(currentSongId) },
                },
            }
        : undefined);

    return null;
};
