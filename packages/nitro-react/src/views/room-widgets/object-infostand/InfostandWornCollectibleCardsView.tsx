import { GetRenderer, GetRoomEngine } from '@nitrodevco/nitro-renderer';
import { Container as PixiContainer, Texture } from 'pixi.js';
import { useEffect, useState } from 'react';

import { useViewportSize } from '#base/hooks';
import { Box, ClientPointToStage, findTemplateChild, FloatingPopup, GlobalRect, LayoutImage, loadTexture, TemplateItem, TemplateWindow, TemplateWindows, useLatest, useLayoutSize, useTemplate } from '#base/theme';
import { placeWornCollectibleCards, WornCollectibleCard } from '#base/utils';

const TEMPLATE = 'habbo-room-ui-com/worn_collectible_cards';
/** The list's one item, taken out as the prototype of every card (`removeListItemAt(0)`). */
const CARD = 'card';
const ICON = 'icon';

/** `unk_c97dfe`: each text `ceil(textHeight) + 4` high, the card at least 10 higher than the two (build 135). */
const TEXT_PADDING = 4;
const CARD_TEXT_MARGIN = 10;

/** `getFurnitureIcon(furniId)`: a floor furni's icon. */
const furniIconUrl = (furniId: number): string => GetRoomEngine().getFurnitureFloorIconUrl(furniId) ?? '';

const contains = (rect: GlobalRect, x: number, y: number) => (x >= rect.x) && (x < (rect.x + rect.width)) && (y >= rect.y) && (y < (rect.y + rect.height));

/**
 * `unk_c97dfe`: the name above the serial, each its text's height, the card grown to hold them; build
 * 135 centres the two texts and the icon in the card's height.
 */
const arrangeCard = ({ find, root }: TemplateWindows) => {
    const name = find('item_name');
    const serial = find('serial');
    const icon = find(ICON);
    const card = root();

    if (!name || !serial || !card) return;

    name.setHeight(Math.ceil(name.textHeight) + TEXT_PADDING);
    serial.setHeight(Math.ceil(serial.textHeight) + TEXT_PADDING);

    const textHeight = name.height + serial.height;

    card.setHeight(Math.max(card.height, textHeight + CARD_TEXT_MARGIN));
    name.setY(Math.floor((card.height - textHeight) / 2));
    serial.setY(name.y + name.height);
    icon?.setY(Math.floor((card.height - icon.height) / 2));
};

export interface InfostandWornCollectibleCardsViewProps {
    cards: readonly WornCollectibleCard[];
    /** The badge's global rect: the cards centre on it, and a press on it is not outside. */
    anchor: GlobalRect;
    /** The infostand's `info_border`, global. */
    border: GlobalRect;
    /** `WME_OVER` / `WME_OUT` on the cards. */
    onPointerOver: () => void;
    onPointerOut: () => void;
    onClose: () => void;
}

/**
 * Build 128's worn collectible cards - the `habbo-room-ui-com/worn_collectible_cards` window
 * `UnknownClass_16f02a.open` builds on the desktop for a user infostand's worn collectible badge.
 *
 * Each card is a clone of the list's `card` (`unk_c97dfe`): `item_name` and `serial` each
 * `ceil(textHeight) + 4` high, the serial under the name, the card at least 10 higher than the two,
 * and since build 135 the texts and the icon centred in its height;
 * its `icon` is `icon_nft` for the NFT avatar's card, else the furni's icon once it is in
 * (`imageReady`), scaled down to fit the window and never up. The window is as high as its cards,
 * at most the desktop's height, placed left of the infostand or right of it where there is no room
 * (`placeWornCollectibleCards`).
 *
 * While it shows, a press anywhere but on it or its badge closes it (`onMouseDown` on the stage), and
 * so does Esc (`unk_ebde77`).
 */
export const InfostandWornCollectibleCardsView = ({ cards, anchor, border, onPointerOver, onPointerOut, onClose }: InfostandWornCollectibleCardsViewProps) => {
    const template = useTemplate(TEMPLATE);
    const viewport = useViewportSize();
    const [ node, setNode ] = useState<PixiContainer | null>(null);
    const size = useLayoutSize(node);
    // Each furni icon once it has loaded, by its url.
    const [ icons, setIcons ] = useState<ReadonlyMap<string, Texture>>(() => new Map());
    const nodeRef = useLatest(node);
    const anchorRef = useLatest(anchor);
    const onCloseRef = useLatest(onClose);
    const urls = [ ...new Set(cards.flatMap(card => ((card.furniId !== undefined) ? [ furniIconUrl(card.furniId) ] : [])).filter(url => !!url)) ].sort().join('\n');

    useEffect(() => {
        if (!urls) return;

        let cancelled = false;

        for (const url of urls.split('\n')) {
            void loadTexture(url).then((texture) => {
                if (!texture || cancelled) return;

                setIcons(current => ((current.get(url) === texture) ? current : new Map(current).set(url, texture)));
            });
        }

        return () => {
            cancelled = true;
        };
    }, [ urls ]);

    // `open` listens on the stage until `close`: a press outside the cards and the badge, and Esc.
    useEffect(() => {
        const onPointerDown = (event: PointerEvent) => {
            const canvas = GetRenderer().canvas;

            if (!canvas) return;

            const point = ClientPointToStage(canvas, event.clientX, event.clientY);

            if (nodeRef.current?.getBounds().containsPoint(point.x, point.y) || contains(anchorRef.current, point.x, point.y)) return;

            onCloseRef.current();
        };

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onCloseRef.current();
        };

        window.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('keydown', onKeyDown);

        return () => {
            window.removeEventListener('pointerdown', onPointerDown);
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [ nodeRef, anchorRef, onCloseRef ]);

    const list = template?.elements[0];
    const icon = list && findTemplateChild(list.children, ICON);

    if (!template || !list || !icon || !cards.length) return null;

    const items: TemplateItem[] = cards.map((card, index) => {
        const url = (card.furniId !== undefined) ? furniIconUrl(card.furniId) : undefined;
        const texture = url ? icons.get(url) : undefined;

        return {
            key: String(index),
            from: CARD,
            // `addListItem`.
            append: true,
            bindings: {
                item_name: { caption: card.name },
                serial: { caption: card.serial },
                // `zoomX = zoomY = min(1, width / bitmap.width, height / bitmap.height)`.
                [ICON]: (card.furniId === undefined)
                    ? { asset: LayoutImage('habbo-room-ui-com/icon_nft.png') }
                    : { asset: texture ? url : undefined, zoom: texture ? Math.min(1, icon.width / texture.width, icon.height / texture.height) : 1 },
            },
            arrange: arrangeCard,
        };
    });

    // `open`: `height = min(scrollableRegion.height, desktop.height)`.
    const arrange = ({ root }: TemplateWindows) => {
        const cardsWindow = root();

        if (cardsWindow) cardsWindow.setHeight(Math.min(cardsWindow.scrollableRegion.height, viewport.height));
    };

    const { x, y } = placeWornCollectibleCards({
        borderLeft: border.x,
        borderRight: border.x + border.width,
        triggerTop: anchor.y,
        triggerHeight: anchor.height,
        width: size.width || list.width,
        height: size.height,
        desktopWidth: viewport.width,
        desktopHeight: viewport.height,
    });

    return (
        <FloatingPopup
            x={x}
            y={y}
            // The press test above spares the badge, which this one would not.
            onOutsideClick={() => undefined}
        >
            <Box
                ref={setNode}
                onPointerOver={onPointerOver}
                onPointerOut={onPointerOut}
                layout={{ flexDirection: 'column' }}
            >
                <TemplateWindow
                    id={TEMPLATE}
                    bindings={{ '': { items } }}
                    arrange={arrange}
                />
            </Box>
        </FloatingPopup>
    );
};
