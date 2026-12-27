import { RoomGeometryScaleType } from '@nitrodevco/nitro-api';
import { GetRoomContentLoader } from '@nitrodevco/nitro-renderer';
import { useState } from 'react';

import { confirmMarketplaceOffer, releaseMarketplaceOfferItems } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { INVENTORY_FURNI_CATEGORY_POSTER, InventoryFurniItem, useInventoryMarketplaceActions, useInventoryStore } from '#base/context/inventory';
import { useFurnitureData, useTranslation } from '#base/context/system';
import { useUserStore } from '#base/context/user';
import { useFurnitureImageTexture } from '#base/hooks';
import { Box, TemplateBindings, TemplateWindow } from '#base/theme';
import { calculateMarketplaceFinalPrice, getMarketplaceRecipients, MarketplaceRecipient } from '#base/utils';
import { LimitedItemPreviewOverlayView } from '#base/views/shared/LimitedItemPreviewOverlayView';
import { RarityItemGridOverlayView } from '#base/views/shared/RarityItemGridOverlayView';

import { filterMarketplaceRecipients } from './marketplaceRecipients';

/** `furni_image`'s size in the layout: the picture is drawn into a bitmap this big. */
const FURNI_IMAGE_SIZE = 70;

/** What is not a number is 0, as with AS3's `int(parseInt(...))`. */
const toInt = (text: string) => {
    const value = parseInt(text, 10);

    return isNaN(value) ? 0 : value;
};

/** The item at 64 facing 90 degrees, centred in a bitmap of `furni_image`'s size and cut to it. */
const OfferItemImage = ({ item }: { item: InventoryFurniItem }) => {
    const furniData = useFurnitureData(item.typeId, item.isWallItem);
    // A poster is drawn as its own `poster<id>`.
    const className = (furniData && item.isWallItem) ? GetRoomContentLoader().getFurnitureWallNameForTypeId(item.typeId, item.stuffData.getLegacyString() || undefined) : furniData?.className;
    const { texture, width, height } = useFurnitureImageTexture(className, furniData?.colorIndex ?? 0, 2, RoomGeometryScaleType.ZoomedIn, item.isWallItem ? 0 : item.extra);

    if (!texture) return null;

    return (
        <Box
            pointerTransparent
            layout={{ position: 'absolute', left: 0, top: 0, width: FURNI_IMAGE_SIZE, height: FURNI_IMAGE_SIZE, overflow: 'hidden' }}
        >
            <pixiSprite
                texture={texture}
                eventMode="none"
                layout={{ position: 'absolute', left: Math.trunc((FURNI_IMAGE_SIZE - width) * 0.5), top: Math.trunc((FURNI_IMAGE_SIZE - height) * 0.5), width, height }}
            />
        </Box>
    );
};

interface InventoryMakeMarketplaceOfferViewProps {
    item: InventoryFurniItem;
    maxAmount: number;
}

/**
 * The dialog for putting an item on the marketplace (`make_marketplace_offer_xml`), centred.
 *
 * - The offer is public, or private to a friend picked in `offer_recipient`, which
 *   `recipient_search` filters. It starts public, and a choice is kept only while it is still
 *   listed.
 * - The price stat lines show once the item's stats arrive, each only for a value above 0. Before
 *   then `copy suggested price` shows as the layout has it and does nothing.
 * - A price above the maximum becomes the maximum, and the amount is kept within its limits. Posting
 *   is disabled under the minimum price or with no recipient chosen.
 * - Posting asks for confirmation and closes the window. Every way out releases the locked items,
 *   which takes this window with it.
 */
export const InventoryMakeMarketplaceOfferView = ({ item, maxAmount }: InventoryMakeMarketplaceOfferViewProps) => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const configuration = useInventoryStore(x => x.marketplaceConfiguration);
    const stats = useInventoryStore(x => x.marketplaceViewStats);
    const friends = useUserStore(x => x.friends);
    const { setMarketplaceView } = useInventoryMarketplaceActions();
    const [ priceText, setPriceText ] = useState('');
    const [ amountText, setAmountText ] = useState('1');
    // Taken once, as the window opens.
    const [ friendsByName ] = useState(() => getMarketplaceRecipients(friends));
    const [ searchText, setSearchText ] = useState('');
    // The menu's choice: `null` the public offer, which it starts on, and `undefined` nothing.
    const [ chosen, setChosen ] = useState<MarketplaceRecipient | null | undefined>(null);
    // What the menu lists, and where the choice is in it.
    const listed = filterMarketplaceRecipients(friendsByName, searchText);
    const selection = (chosen === undefined) ? -1 : listed.indexOf(chosen);
    // Shown by the menu while nothing is chosen.
    const menuCaption = listed.length ? t('sellinmarketplace.select_friend', 'Select a friend') : t('friendlist.search.nofriendsfound', 'No friends found');
    const privateOfferLine = (name: string) => `${t('shop.marketplace.offered_to.label', 'Offered to:')} ${name}`;

    // The menu is listed anew, keeping the choice only while it is still listed.
    const changeSearch = (text: string) => {
        setSearchText(text);

        if ((chosen !== undefined) && !filterMarketplaceRecipients(friendsByName, text).includes(chosen)) setChosen(undefined);
    };

    // Releases the items.
    const [ frame ] = useState(() => ({ id: 'inventory-make-marketplace-offer', centered: true, rememberPosition: false, onClose: releaseMarketplaceOfferItems }));

    const legacyString = item.stuffData.getLegacyString();
    const isPoster = (item.category === INVENTORY_FURNI_CATEGORY_POSTER);
    const nameKey = isPoster ? `poster_${legacyString}_name` : `${item.isWallItem ? 'wallItem' : 'roomItem'}.name.${item.typeId}`;
    const descKey = isPoster ? `poster_${legacyString}_desc` : `${item.isWallItem ? 'wallItem' : 'roomItem'}.desc.${item.typeId}`;
    // The name, for the confirmation.
    const furniName = t(nameKey);

    // Kept within 1 and the maximum amount, and written back into the field.
    const parseOfferAmount = (text: string) => Math.min(maxAmount, Math.max(1, toInt(text)));

    /** Checks what the fields would hold after this change. */
    const checkPrice = (nextPrice: string, nextAmount: string) => {
        let price = nextPrice;

        if (toInt(price) > configuration.offerMaxPrice) price = String(configuration.offerMaxPrice);

        setPriceText(price);
        setAmountText(String(parseOfferAmount(nextAmount)));
    };

    const price = toInt(priceText);
    const priceValid = (price >= configuration.offerMinPrice);
    const finalPriceText = priceValid
        ? `${t('sell.in.marketplace.revenue.label')}: ${calculateMarketplaceFinalPrice(price, configuration.sellingFeePercentage, configuration.halfTaxLimit)}`
        : t('shop.marketplace.invalid.price', '', { minPrice: String(configuration.offerMinPrice), maxPrice: String(configuration.offerMaxPrice) });

    // Does nothing while no recipient is chosen; else asks for confirmation and closes the window.
    const post = () => {
        if (selection < 0) return;

        const offerPrice = toInt(priceText);
        const amount = parseOfferAmount(amountText);
        const finalPrice = calculateMarketplaceFinalPrice(offerPrice, configuration.sellingFeePercentage, configuration.halfTaxLimit);
        const key = (amount > 1) ? 'inventory.marketplace.confirm_offer.info.multiple' : 'inventory.marketplace.confirm_offer.info';
        const currency = t('catalog.marketplace.offer.credits');
        let text = (amount > 1)
            ? t(key, key, { amount: String(amount), furniname: furniName, price: String(offerPrice), total: String(finalPrice * amount), currency })
            : t(key, key, { furniname: furniName, price: String(finalPrice), currency });
        const recipientUserId = chosen ? chosen.id : null;

        if (chosen) text += `\n\n${privateOfferLine(chosen.name)}`;

        confirmMarketplaceOffer(send, text, offerPrice, amount, recipientUserId);
        setMarketplaceView(undefined);
    };

    const copySuggestedPrice = () => {
        if (!stats || (stats.suggestedPrice <= 0)) return;

        const suggested = String(stats.suggestedPrice);

        void navigator.clipboard?.writeText(suggested).catch(() => undefined);
        checkPrice(suggested, amountText);
    };

    /** Shows a line only for a value above 0. */
    const statLine = (value: number | undefined, text: () => string) => ((value !== undefined) && (value > 0))
        ? { visible: true, caption: text() }
        : { visible: false, caption: '' };

    const isLimited = (item.stuffData.uniqueNumber > 0);
    const rarityLevel = item.stuffData.rarityLevel;

    let expiration = menuCaption;

    if (chosen === null) expiration = t('inventory.marketplace.make_offer.expiration_info_days', '', { days: String(configuration.expirationHours / 24) });
    else if (chosen) expiration = privateOfferLine(chosen.name);

    const bindings: TemplateBindings = {
        furni_image: { children: <OfferItemImage item={item} /> },
        unique_item_overlay_widget: isLimited
            ? {
                    visible: true,
                    children: (
                        <LimitedItemPreviewOverlayView
                            serialNumber={item.stuffData.uniqueNumber}
                            seriesSize={item.stuffData.uniqueSeries}
                        />
                    ),
                }
            : { visible: false },
        rarity_item_overlay_widget: (rarityLevel >= 0)
            ? { visible: true, children: <RarityItemGridOverlayView rarityLevel={rarityLevel} /> }
            : { visible: false },
        furni_name: { caption: `\${${nameKey}}` },
        furni_desc: { caption: `\${${descKey}}` },
        expiration_info: { caption: expiration },
        recipient_search: { caption: searchText, onChange: changeSearch },
        offer_recipient: {
            caption: (selection < 0) ? menuCaption : undefined,
            options: listed.map(entry => entry?.name ?? t('shop.marketplace.public.offer', 'Public offer')),
            selection,
            onSelect: index => setChosen(listed[index]),
        },
        amount_request: { caption: t('sellinmarketplace.amount', '', { max_amount: String(maxAmount) }) },
        price_input: { caption: priceText, restrict: '0-9', onChange: value => checkPrice(value, amountText) },
        amount_input: { caption: amountText, restrict: '0-9', onChange: value => checkPrice(priceText, value) },
        average_price: statLine(stats?.averagePrice, () => t('inventory.marketplace.make_offer.average_price', '', { days: String(configuration.averagePricePeriod), price: String(stats?.averagePrice) })),
        lowest_price: statLine(stats?.lowestCurrentPrice, () => t('inventory.marketplace.make_offer.lowest_price', '', { price: String(stats?.lowestCurrentPrice) })),
        suggested_price: statLine(stats?.suggestedPrice, () => t('inventory.marketplace.make_offer.suggested_price', '', { price: String(stats?.suggestedPrice) })),
        copy_suggested_price_button: { visible: stats ? (stats.suggestedPrice > 0) : true, onPointerTap: copySuggestedPrice },
        final_price: { caption: finalPriceText },
        make_offer_button: { disabled: !priceValid || (selection < 0), onPointerTap: post },
        cancel_make_offer_button: { onPointerTap: releaseMarketplaceOfferItems },
    };

    return (
        <TemplateWindow
            id="habbo-inventory-com/make_marketplace_offer_xml"
            frame={frame}
            bindings={bindings}
        />
    );
};
