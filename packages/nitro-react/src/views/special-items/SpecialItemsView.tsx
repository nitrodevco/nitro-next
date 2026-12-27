/**
 * The special items display (`SpecialItemsView`, layout `special_items_display_xml`), opened by a
 * `special_items_display/<key>` link: a set's items on a carousel, the plaque of the item in focus,
 * and the claim button while the set has a claim.
 *
 * Not ported: fading the item scroll area's slider with the plaque. No element bindings reach its
 * track and bar, so the bar stays opaque.
 */
import { RoomGeometryScaleType } from '@nitrodevco/nitro-api';
import { GetRoomEngine, GetTicker } from '@nitrodevco/nitro-renderer';
import { Ticker } from 'pixi.js';
import { useEffect } from 'react';

import { claimSpecialItems } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { getSpecialItemPoint, getSpecialItemWindowPosition, SPECIAL_ITEMS_CLAIM_STATE_CLAIMABLE, SPECIAL_ITEMS_CLAIM_STATE_CLAIMED, SPECIAL_ITEMS_CLAIM_STATE_NOT_APPLICABLE, SpecialItem, useSpecialItemsActions, useSpecialItemsStore } from '#base/context/special-items';
import { useTranslation } from '#base/context/system';
import { useFurnitureImageTexture } from '#base/hooks';
import { TemplateItem, TemplateWindow, ThemeImage, useTemplateFrame } from '#base/theme';

/** `claim_spacer`'s height while the set has a claim, which grows the window. */
const CLAIM_HEIGHT = 20;

/** The furni at 90 degrees, at the widget's `bottom center` pivot. */
const SpecialItemImage = ({ item }: { item: SpecialItem }) => {
    const { texture } = useFurnitureImageTexture(item.className, item.colorIndex, 90, RoomGeometryScaleType.ZoomedIn);

    if (!texture) return null;

    return (
        <ThemeImage
            texture={texture}
            bitmap={{ stretchedX: false, stretchedY: false, pivot: 'bottom center' }}
            layout={{ position: 'absolute', left: 0, top: 0, width: 200, height: 200 }}
        />
    );
};

export interface SpecialItemsViewProps {
    onClose: () => void;
}

export const SpecialItemsView = ({ onClose }: SpecialItemsViewProps) => {
    const { send } = useWebSocketContext();
    const t = useTranslation();
    const key = useSpecialItemsStore(x => x.key);
    const displayKey = useSpecialItemsStore(x => x.displayKey);
    const items = useSpecialItemsStore(x => x.items);
    const claimState = useSpecialItemsStore(x => x.claimState);
    const rotation = useSpecialItemsStore(x => x.rotation);
    const { showNextSpecialItem, showPreviousSpecialItem, showSpecialItem, stepSpecialItems } = useSpecialItemsActions();
    const frame = useTemplateFrame({ id: 'special_items_display', centered: true, rememberPosition: false, onClose });

    // Runs every frame, and does nothing at rest.
    const animating = rotation.animating;

    useEffect(() => {
        if (!animating) return;

        const tick = (ticker: Ticker) => stepSpecialItems(ticker.deltaMS);

        GetTicker().add(tick);

        return () => {
            GetTicker().remove(tick);
        };
    }, [ animating ]);

    const total = items.length;
    const plaque = items[rotation.plaqueItem];
    const hasClaim = (claimState !== SPECIAL_ITEMS_CLAIM_STATE_NOT_APPLICABLE);
    // The window and header take the title of the set they were filled for.
    const setKey = displayKey || key;

    const elements: TemplateItem[] = items.map(item => ({
        key: `${setKey}:${item.index}`,
        from: 'product_display_template',
        bindings: { '': { alpha: rotation.elementBlends[item.index] ?? 1, children: <SpecialItemImage item={item} /> } },
        arrange: ({ root }) => {
            const { x, y } = getSpecialItemWindowPosition(getSpecialItemPoint(item.index, rotation.placedPosition, total));

            root()?.setX(x);
            root()?.setY(y);
        },
    }));

    const pages: TemplateItem[] = items.map(item => ({
        key: String(item.index),
        from: 'page_template',
        bindings: {
            '': { onPointerTap: () => showSpecialItem(item.index) },
            page_image: { asset: `habbo-window-manager-com-progress_disk_etched_${(item.index === rotation.target) ? 'on' : 'off'}` },
        },
    }));

    return (
        <TemplateWindow
            id="habbo-catalog-com/special_items_display_xml"
            frame={frame}
            parameters={{ 'special_items.title': { set_name: t(`special_items.${setKey}.title`, '') } }}
            arrange={({ find }) => find('claim_spacer')?.setHeight(hasClaim ? CLAIM_HEIGHT : 0)}
            bindings={{
                set_title: { caption: t(`special_items.${setKey}.header.title`, '') },
                set_desc: { caption: t(`special_items.${setKey}.header.desc`, '') },
                spotlight_base_img: { alpha: rotation.spotlightBlend },
                spotlight_img: { alpha: rotation.spotlightBlend },
                item_rotation: { items: elements },
                previous_button: { onPointerTap: showPreviousSpecialItem },
                next_button: { onPointerTap: showNextSpecialItem },
                page_list: { items: pages },
                claim_container: { visible: hasClaim },
                claim_btn: {
                    disabled: claimState !== SPECIAL_ITEMS_CLAIM_STATE_CLAIMABLE,
                    caption: (claimState === SPECIAL_ITEMS_CLAIM_STATE_CLAIMED) ? '${special_items.claimed}' : '${special_items.claim}',
                    onPointerTap: () => claimSpecialItems(send),
                },
                item_title: { ...(plaque && { caption: plaque.name }), alpha: rotation.plaqueBlend },
                item_desc: { ...(plaque && { caption: plaque.description }), alpha: rotation.plaqueBlend },
                product_icon: {
                    alpha: rotation.plaqueBlend,
                    // `product_icon_xml`'s 46x40 bitmap at -3,0 of the 40x40 widget, centred.
                    children: plaque && (
                        <ThemeImage
                            src={GetRoomEngine().getFurnitureFloorIconUrl(plaque.furniTypeId)}
                            bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center' }}
                            layout={{ position: 'absolute', left: -3, top: 0, width: 46, height: 40 }}
                        />
                    ),
                },
            }}
        />
    );
};
