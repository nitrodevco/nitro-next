/**
 * The popup that names what a trade slot holds (`ItemPopupCtrl`, `item_popup_xml`): a furni's name,
 * picture and limited serial, or a collectible's product preview, beside the slot with an arrow
 * pointing at it.
 *
 * Flash adds it to the slot itself; here it floats over the desktop at the slot's screen rectangle.
 *
 * Not ported: the collectible effect preview (the effect previewer needs a room of its own), and the
 * furni's larger render and external images, for which the slot's icon shows.
 */
import { CollectiblePreview } from '#base/context/collectibles';
import { FloatingPopup, LayoutImage, TemplateBindings, TemplateWindow, TemplateWindows, useTextureFromUrl } from '#base/theme';
import { CollectiblesPreviewSlots, CollectiblesProductPreview } from '#base/views/shared/CollectiblesProductPreview';
import { LimitedItemPreviewOverlayView } from '#base/views/shared/LimitedItemPreviewOverlayView';

/** Negative, so the popup sits 5px into the slot it points at. */
const BOUNDS_MARGIN = -5;

/** The most of the picture that is shown. */
const IMAGE_MAX_WIDTH = 180;
const IMAGE_MAX_HEIGHT = 200;

/** The gap under the picture, and under a collectible's preview. */
const IMAGE_BOTTOM_PADDING = 10;
const NFT_BOTTOM_PADDING = 28;

/** From `item_popup_xml`; the popup's height is taken from these. */
const ITEM_IMAGE_TOP = 22;
const NFT_IMAGE_BOTTOM = 29 + 146;
const NFT_IMAGE_WIDTH = 170;
const NFT_IMAGE_HEIGHT = 146;

/** The arrow on the popup's left edge. */
const ARROW_LEFT_ASSET = 'habbo-inventory-com-popup_arrow_left';
const ARROW_LEFT_WIDTH = 6;
const ARROW_LEFT_HEIGHT = 11;

/** `product_image.xml`'s windows, over the widget's 170x146. */
const NFT_IMAGE_SLOTS: CollectiblesPreviewSlots = {
    productPreview: { left: 0, top: 0, width: NFT_IMAGE_WIDTH, height: NFT_IMAGE_HEIGHT },
    unknown: { left: 0, top: 0, width: NFT_IMAGE_WIDTH, height: NFT_IMAGE_HEIGHT, src: LayoutImage('habbo-window-manager-com/collectables_icon_curator_stamp_large.png'), stretched: false },
    placeholder: { left: 0, top: 0, width: NFT_IMAGE_WIDTH, height: NFT_IMAGE_HEIGHT, src: LayoutImage('habbo-window-manager-com/collectables_collection_default.png'), centered: true },
    badge: { left: 0, top: 0, width: NFT_IMAGE_WIDTH, height: NFT_IMAGE_HEIGHT, zoom: 2 },
    pet: { left: 0, top: 0, width: NFT_IMAGE_WIDTH, height: NFT_IMAGE_HEIGHT, zoom: 1, shrinkOnOverflow: false },
    avatar: { left: (NFT_IMAGE_WIDTH - 90) / 2, top: (NFT_IMAGE_HEIGHT - 130) / 2, width: 90, height: 130 },
};

/** The slot's rectangle in screen space, where the popup is anchored. */
export interface InventoryTradingItemPopupAnchor {
    x: number;
    y: number;
    width: number;
    height: number;
}

/** A furni's picture and limited edition, or a collectible's product. */
export type InventoryTradingItemPopupContent =
    | { kind: 'furni'; imageUrl: string; uniqueSerialNumber: number; uniqueSeriesSize: number }
    | { kind: 'nft'; preview: CollectiblePreview };

interface InventoryTradingItemPopupProps {
    anchor: InventoryTradingItemPopupAnchor;
    name: string;
    content: InventoryTradingItemPopupContent;
    onDismiss: () => void;
}

export const InventoryTradingItemPopup = ({ anchor, name, content, onDismiss }: InventoryTradingItemPopupProps) => {
    const texture = useTextureFromUrl((content.kind === 'furni') ? (content.imageUrl || undefined) : undefined);
    // A missing picture counts as 1x1, as Flash's transparent bitmap.
    const imageWidth = Math.min(IMAGE_MAX_WIDTH, texture?.width ?? 1);
    const imageHeight = Math.min(IMAGE_MAX_HEIGHT, texture?.height ?? 1);
    const height = (content.kind === 'nft') ? (NFT_IMAGE_BOTTOM + NFT_BOTTOM_PADDING) : (ITEM_IMAGE_TOP + imageHeight + IMAGE_BOTTOM_PADDING);
    const unique = (content.kind === 'furni') && (content.uniqueSerialNumber > 0);

    const bindings: TemplateBindings = (content.kind === 'nft')
        ? {
                item_name_text: { caption: name },
                nft_image: {
                    visible: true,
                    children: (
                        <CollectiblesProductPreview
                            preview={content.preview}
                            slots={NFT_IMAGE_SLOTS}
                        />
                    ),
                },
                nft_overlay_icon: { visible: true },
                unique_item_overlay_widget: { visible: false },
                item_image: { visible: false },
                arrow_pointer: { asset: ARROW_LEFT_ASSET },
            }
        : {
                item_name_text: { caption: name },
                nft_image: { visible: false },
                nft_overlay_icon: { visible: false },
                item_image: { visible: true, asset: content.imageUrl },
                unique_item_overlay_widget: unique
                    ? {
                            visible: true,
                            children: (
                                <LimitedItemPreviewOverlayView
                                    serialNumber={content.uniqueSerialNumber}
                                    seriesSize={content.uniqueSeriesSize}
                                />
                            ),
                        }
                    : { visible: false },
                arrow_pointer: { asset: ARROW_LEFT_ASSET },
            };

    const arrange = ({ find, root }: TemplateWindows) => {
        const window = root();

        if (!window) return;

        if (content.kind === 'furni') {
            const image = find('item_image');

            if (image) {
                image.setWidth(imageWidth);
                image.setHeight(imageHeight);
                image.setX(Math.trunc((window.width - image.width) / 2));
            }
        }

        window.setHeight(height);
        find('arrow_pointer')?.setRectangle(-ARROW_LEFT_WIDTH + 1, Math.trunc((window.height - ARROW_LEFT_HEIGHT) / 2), ARROW_LEFT_WIDTH, ARROW_LEFT_HEIGHT);
    };

    return (
        <FloatingPopup
            x={anchor.x + anchor.width + BOUNDS_MARGIN}
            y={Math.trunc(anchor.y + ((anchor.height - height) / 2))}
            onOutsideClick={onDismiss}
        >
            <TemplateWindow
                id="habbo-inventory-com/item_popup_xml"
                bindings={bindings}
                arrange={arrange}
            />
        </FloatingPopup>
    );
};
