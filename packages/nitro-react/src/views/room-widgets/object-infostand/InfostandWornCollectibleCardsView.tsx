import { GetRenderer, GetRoomEngine } from '@nitrodevco/nitro-renderer';
import { Container as PixiContainer, Texture } from 'pixi.js';
import { useEffect, useState } from 'react';

import { useViewportSize } from '#base/hooks';
import { Box, ClientPointToStage, findTemplateChild, FloatingPopup, GlobalRect, LayoutImage, loadTexture, TemplateItem, TemplateWindow, TemplateWindows, useLatest, useLayoutSize, useTemplate } from '#base/theme';
import { placeWornCollectibleCards, WornCollectibleCard } from '#base/utils';

const TEMPLATE = 'habbo-room-ui-com/worn_collectible_cards';
/** The list's one item, the prototype of every card. */
const CARD = 'card';
const ICON = 'icon';

/** Each text is `ceil(textHeight)` plus this high, and the card at least 10 higher than the two. */
const TEXT_PADDING = 4;
const CARD_TEXT_MARGIN = 10;

const furniIconUrl = (furniId: number): string => GetRoomEngine().getFurnitureFloorIconUrl(furniId) ?? '';

const contains = (rect: GlobalRect, x: number, y: number) => (x >= rect.x) && (x < (rect.x + rect.width)) && (y >= rect.y) && (y < (rect.y + rect.height));

/**
 * The serial sits under the name; the card grows to hold both, with the texts and icon centred in
 * its height.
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
    onPointerOver: () => void;
    onPointerOut: () => void;
    onClose: () => void;
}

/**
 * The cards of a user infostand's worn collectible badge (`worn_collectible_cards`), left of the
 * infostand or right of it where there is no room. A press anywhere but on them or their badge
 * closes them, as does Esc.
 */
export const InfostandWornCollectibleCardsView = ({ cards, anchor, border, onPointerOver, onPointerOut, onClose }: InfostandWornCollectibleCardsViewProps) => {
    const template = useTemplate(TEMPLATE);
    const viewport = useViewportSize();
    const [ node, setNode ] = useState<PixiContainer | null>(null);
    const size = useLayoutSize(node);
    // The furni icons that have loaded, by url.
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
            append: true,
            bindings: {
                item_name: { caption: card.name },
                serial: { caption: card.serial },
                // Scaled down to fit, never up.
                [ICON]: (card.furniId === undefined)
                    ? { asset: LayoutImage('habbo-room-ui-com/icon_nft.png') }
                    : { asset: texture ? url : undefined, zoom: texture ? Math.min(1, icon.width / texture.width, icon.height / texture.height) : 1 },
            },
            arrange: arrangeCard,
        };
    });

    // At most the desktop's height.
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
            // The stage listener above spares the badge; this one would not.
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
