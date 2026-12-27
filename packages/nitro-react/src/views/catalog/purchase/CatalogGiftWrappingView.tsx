import { RoomGeometryScaleType } from '@nitrodevco/nitro-api';
import { Template, TemplateItem } from '@nitrodevco/nitro-theme';
import { useState } from 'react';

import { closePurchaseDialog, giveGift } from '#base/commands';
import { CatalogPurchaseRequest, useCatalogStore, useCatalogStoreApi } from '#base/context/catalog';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigValue, useSystemStore, useTranslation } from '#base/context/system';
import { ClientGates, useClientGate, useFriends, useOwnUserFigure, useOwnUserGender, useUserStore } from '#base/context/user';
import { useFurnitureImageTexture } from '#base/hooks';
import { Box, escapeMarkup, LayoutImage, TemplateWindow, TemplateWindows, ThemeImage, useAvatarImageTexture, useTemplateLibrary } from '#base/theme';

import { CATALOG_LIBRARY, catalogTemplateId } from '../page/catalogTemplates';

const MAX_SUGGESTIONS = 10;

/** Box type 8, which has one ribbon of its own and no colours. */
const VALENTINES_BOX = 8;

/** The valentine box's ribbon index (`updatePreview`). */
const VALENTINES_RIBBON_INDEX = 10;

/** The preview faces 180 degrees. */
const PREVIEW_DIRECTION = 4;

/** `updateUnknownSenderAvatarImage`: a moderator hiding their face shows the incognito head. */
const GIFT_INCOGNITO = LayoutImage('habbo-catalog-com/gift_incognito.png');
const GIFT_INCOGNITO_SIZE = { width: 37, height: 48 };

/** The row colours and the highlight. */
const COLOR_EVEN = 0xFFEEEEEE;
const COLOR_ODD = 0xFFFFFFFF;
const COLOR_HIGHLIGHT = 0xFFCCD1DA;

/** The height of `suggestion_list_item_new`. */
const SUGGESTION_ROW_HEIGHT = 20;

/** Where `suggestion_container` sits in the window's content. */
const SUGGESTION_CONTAINER_X = 18;
const SUGGESTION_CONTAINER_Y = 10 + 39;
const SUGGESTION_CONTAINER_WIDTH = 264;

/** A bitmap's picture, centred in it and cut to it. */
const CENTRED = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' } as const;

/** The box and ribbon indices after wrapping round and applying the valentine rule. */
const normalizeSelection = (boxIndex: number, ribbonIndex: number, boxTypes: readonly number[], ribbonTypes: readonly number[]) => {
    let box = boxIndex;
    let ribbon = ribbonIndex;

    if (ribbon < 0) ribbon = ribbonTypes.length - 1;
    if (ribbon > (ribbonTypes.length - 1)) ribbon = 0;
    if (box < 0) box = boxTypes.length - 1;
    if (box > (boxTypes.length - 1)) box = 0;

    if (boxTypes[box] === VALENTINES_BOX) {
        ribbon = VALENTINES_RIBBON_INDEX;

        if (ribbon > (ribbonTypes.length - 1)) ribbon = 0;
    }

    return { box, ribbon };
};

/** Markup for `name_text` with the typed part in bold; `undefined` when nothing is bold. */
const suggestionMarkup = (name: string, typed: string) => {
    if (!typed.length) return undefined;

    const start = name.toLowerCase().indexOf(typed.toLowerCase());

    if (start === -1) return undefined;

    const end = Math.min(start + typed.length, name.length);

    return `${escapeMarkup(name.slice(0, start))}<b>${escapeMarkup(name.slice(start, end))}</b>${escapeMarkup(name.slice(end))}`;
};

const suggestionItem = (from: Template, name: string, typed: string, index: number, highlighted: boolean, onHover: () => void, onSelect: () => void): TemplateItem => {
    const markup = suggestionMarkup(name, typed);

    return {
        key: name,
        from,
        bindings: {
            '': { color: highlighted ? COLOR_HIGHLIGHT : (((index % 2) === 0) ? COLOR_EVEN : COLOR_ODD), onPointerOver: onHover, onPointerTap: onSelect },
            name_text: (markup === undefined) ? { caption: name } : { htmlText: markup },
        },
    };
};

/** One swatch of `color_grid`, tinted in the box furni's first colour. */
const paletteItem = (from: Template, index: number, colour: number, selected: boolean, onSelect: () => void): TemplateItem => ({
    // By place: the server's list may name a furni twice, and Flash adds an item for each.
    key: String(index),
    from,
    bindings: {
        '': { onPointerTap: onSelect },
        color: { color: colour & 0xFFFFFF },
        selection: { visible: selected },
    },
});

export interface CatalogGiftWrappingViewProps {
    purchase: CatalogPurchaseRequest;
}

/**
 * The gift window (`gift_wrapping`), which replaces the purchase confirmation for a gift.
 *
 * Typing a name suggests up to ten friends, and two or more suggestions hide the message field. A
 * moderator may hide their face, which shows the incognito head and hides the "from" line. Once
 * sent, the gift button stays locked unless the receiver is not found or the purse is short.
 *
 * The default box is free and has no colour or ribbon; the valentine box (8) has its own ribbon and
 * no colour, and boxes 3 to 6 no colour. As in Flash, the ribbon index starts at the first ribbon
 * type's value and the ribbon title names the index, not the type.
 *
 * Flash matches a friend with `String.search`, which reads the typed text as a regular expression;
 * here it is plain text, so `.` or `(` are themselves.
 *
 * Unlike the template, the suggestions are a clone of `suggestion_container` added last to the
 * window, so that they draw on top, as in Flash.
 */
export const CatalogGiftWrappingView = ({ purchase }: CatalogGiftWrappingViewProps) => {
    const giftWrappingConfiguration = useCatalogStore(x => x.giftWrappingConfiguration);
    const defaultStuffType = useCatalogStore(x => x.giftDefaultStuffType);
    const giveGiftEnabled = useCatalogStore(x => x.giveGiftEnabled);
    const floorItems = useSystemStore(x => x.floorItems);
    const friends = useFriends();
    const userName = useUserStore(x => x.name);
    const figure = useOwnUserFigure();
    const gender = useOwnUserGender();
    // A moderator may send the gift without their face.
    const isModerator = useClientGate(ClientGates.GiftHideSender);
    const giftCard = useConfigValue<string>('catalog.gift_wrapping_new.gift_card') ?? '';
    const defaultBoxIndex = useConfigValue<number>('catalog.purchase.gift_wrapping.default_box_index') ?? 0;
    const templates = useTemplateLibrary(CATALOG_LIBRARY);
    const store = useCatalogStoreApi();
    const { send } = useWebSocketContext();
    const t = useTranslation();

    const stuffTypes = giftWrappingConfiguration?.stuffTypes ?? [];
    const ribbonTypes = giftWrappingConfiguration?.ribbonTypes ?? [];
    // The configuration's box types, then the drawn default box.
    const boxTypes = [ ...(giftWrappingConfiguration?.boxTypes ?? []), defaultStuffType ];

    const [ receiverName, setReceiverName ] = useState(purchase.receiverName ?? '');
    const [ typedName, setTypedName ] = useState('');
    const [ message, setMessage ] = useState('');
    const [ focusedField, setFocusedField ] = useState<'name' | 'message' | undefined>(purchase.receiverName ? 'message' : 'name');
    const [ suggestions, setSuggestions ] = useState<string[]>([]);
    const [ suggestionsVisible, setSuggestionsVisible ] = useState(false);
    const [ highlightIndex, setHighlightIndex ] = useState(-1);
    const [ showFace, setShowFace ] = useState(true);
    const [ selectedStuffType, setSelectedStuffType ] = useState(stuffTypes[0] ?? 0);
    const [ selection, setSelection ] = useState(() => normalizeSelection(((defaultBoxIndex < 0) || (defaultBoxIndex > (boxTypes.length - 1))) ? 0 : defaultBoxIndex, ribbonTypes[0] ?? 0, boxTypes, ribbonTypes));
    const [ frame ] = useState(() => ({ id: 'catalog-gift-wrapping', centered: true, rememberPosition: false, onClose: () => closePurchaseDialog(store) }));

    const boxType = boxTypes[selection.box] ?? 0;
    const isDefaultBox = (boxType === defaultStuffType);
    const isValentines = (boxType === VALENTINES_BOX);
    const ribbonEnabled = !isDefaultBox && !isValentines;
    const colourEnabled = ribbonEnabled && !((boxType >= 3) && (boxType <= 6));
    const previewStuffType = isDefaultBox ? defaultStuffType : selectedStuffType;
    const previewExtra = isDefaultBox ? 0 : ((boxType * 1000) + (ribbonTypes[selection.ribbon] ?? 0));
    const previewFurni = floorItems[previewStuffType];
    const preview = useFurnitureImageTexture(previewFurni?.className, previewFurni?.colorIndex ?? 0, PREVIEW_DIRECTION, RoomGeometryScaleType.ZoomedIn, previewExtra);
    const faceShown = !isModerator || showFace;
    const head = useAvatarImageTexture(faceShown ? figure : undefined, gender, { headOnly: true, cropped: true, direction: 2 });
    const friendNames = Object.values(friends).map(friend => friend.name);

    const hideSuggestions = () => setSuggestionsVisible(false);

    /** A box, ribbon or colour change also closes the list. */
    const select = (box: number, ribbon: number) => {
        setSelection(normalizeSelection(box, ribbon, boxTypes, ribbonTypes));
        hideSuggestions();
    };

    /** An empty list hides; any other shows with its first row highlighted. */
    const showSuggestionList = (names: string[]) => {
        setSuggestions(names);
        setSuggestionsVisible(names.length > 0);
        setHighlightIndex(0);
    };

    /** A suggestion taken: the name goes in and the message field gets the focus. */
    const takeSuggestion = (name: string) => {
        setReceiverName(name);
        setFocusedField('message');
        hideSuggestions();
    };

    const onNameChange = (value: string) => {
        setReceiverName(value);

        if (typedName === value) return;

        const search = value.toLowerCase();
        const matches: string[] = [];

        for (const name of friendNames) {
            if (name.toLowerCase().includes(search)) matches.push(name);
            if (matches.length >= MAX_SUGGESTIONS) break;
        }

        setTypedName(value);
        showSuggestionList(matches);
    };

    /** Wraps past either end of the list. */
    const highlight = (index: number) => {
        let next = index;

        if (next < 0) next = suggestions.length - 1;
        if (next >= suggestions.length) next = 0;

        setHighlightIndex(next);
    };

    const onNameKey = (key: string) => {
        switch (key) {
            case 'ArrowUp':
                highlight(highlightIndex - 1);
                return;
            case 'ArrowDown':
                if (!receiverName.length && !suggestionsVisible && friendNames.length) {
                    showSuggestionList(friendNames.slice(0, MAX_SUGGESTIONS));

                    return;
                }

                highlight(highlightIndex + 1);
                return;
            case 'Enter':
                if (suggestionsVisible && suggestions[highlightIndex]) takeSuggestion(suggestions[highlightIndex]);
                return;
            case 'Tab':
                setFocusedField('message');
                return;
        }
    };

    const onGiveGift = () => {
        if (!giveGiftEnabled) return;

        giveGift(send, store, {
            receiverName,
            message,
            boxStuffTypeId: isDefaultBox ? defaultStuffType : selectedStuffType,
            boxTypeId: isDefaultBox ? 0 : boxType,
            ribbonTypeId: isDefaultBox ? 0 : (ribbonTypes[selection.ribbon] ?? 0),
            showPurchaserName: faceShown,
        });
    };

    const onCancel = () => closePurchaseDialog(store);

    const boxTitle = t(isDefaultBox ? 'catalog.gift_wrapping_new.box.default' : `catalog.gift_wrapping_new.box.${boxType}`);
    const priceTitle = isDefaultBox ? t('catalog.gift_wrapping_new.freeprice') : t('catalog.gift_wrapping_new.price', '', { price: String(giftWrappingConfiguration?.price ?? 0) });
    const ribbonTitle = t(`catalog.gift_wrapping_new.ribbon.${selection.ribbon}`);
    // A picker the box does not have is half blended and disabled.
    const ribbonBlend = ribbonEnabled ? 1 : 0.5;
    const colourBlend = colourEnabled ? 1 : 0.5;

    const paletteTemplate = templates?.[catalogTemplateId('gift_palette_item')];
    const suggestionTemplate = templates?.[catalogTemplateId('suggestion_list_item_new')];

    if (!paletteTemplate || !suggestionTemplate) return null;

    // A box furni the furni data does not know gets no swatch.
    const swatches = stuffTypes.flatMap((stuffType, index) => {
        const colour = floorItems[stuffType]?.colors[0];

        if (colour === undefined) return [];

        return [ paletteItem(paletteTemplate, index, colour, stuffType === selectedStuffType, () => {
            if (!colourEnabled) return;

            setSelectedStuffType(stuffType);
            select(selection.box, selection.ribbon);
        }) ];
    });

    const suggestionHeight = suggestions.length * SUGGESTION_ROW_HEIGHT;

    /** Only the size is set, so the window's align params centre it. */
    const arrange = ({ find }: TemplateWindows) => {
        const avatar = find('avatar_image');
        const image = faceShown ? head : GIFT_INCOGNITO_SIZE;

        if (!avatar || !image.width || !image.height) return;

        avatar.setWidth(image.width);
        avatar.setHeight(image.height);
    };

    return (
        <TemplateWindow
            id={catalogTemplateId('gift_wrapping')}
            frame={frame}
            arrange={arrange}
            bindings={{
                '': {
                    added: suggestionsVisible
                        ? [ {
                                key: 'suggestion_container',
                                from: 'suggestion_container',
                                bindings: {
                                    '': { visible: true },
                                    suggestion_list: { items: suggestions.map((name, index) => suggestionItem(suggestionTemplate, name, typedName, index, index === highlightIndex, () => setHighlightIndex(index), () => takeSuggestion(name))) },
                                },
                                arrange: ({ root, find }) => {
                                    const list = find('suggestion_list');

                                    root()?.setRectangle(SUGGESTION_CONTAINER_X, SUGGESTION_CONTAINER_Y, SUGGESTION_CONTAINER_WIDTH, suggestionHeight);
                                    list?.parent?.setRectangle(1, 0, SUGGESTION_CONTAINER_WIDTH - 1, suggestionHeight);
                                    list?.setRectangle(1, 0, SUGGESTION_CONTAINER_WIDTH - 2, suggestionHeight);
                                },
                            } ]
                        : [],
                },
                // A press on the name field closes the list.
                name_input: { caption: receiverName, onChange: onNameChange, onKeyDown: onNameKey, focused: focusedField === 'name', onFocus: () => setFocusedField('name'), onBlur: () => setFocusedField(field => ((field === 'name') ? undefined : field)), onPointerDown: hideSuggestions },
                name_input_hint: { visible: !receiverName.length, caption: '${catalog.gift_wrapping_new.name_hint}' },
                gift_card: { asset: giftCard.length ? `\${image.library.url}Giftcards/${giftCard}.png` : undefined },
                avatar_image: { children: faceShown
                    ? (head.texture && (
                            <pixiSprite
                                texture={head.texture}
                                width={head.width}
                                height={head.height}
                                layout={{ position: 'absolute', left: 0, top: 0 }}
                            />
                        ))
                    : (
                            <ThemeImage
                                src={GIFT_INCOGNITO}
                                layout={{ position: 'absolute', left: 0, top: 0 }}
                            />
                        ) },
                // Two suggestions or more cover the message field.
                message_input: {
                    visible: !(suggestionsVisible && (suggestions.length >= 2)),
                    caption: message,
                    onChange: setMessage,
                    focused: focusedField === 'message',
                    onFocus: () => {
                        setFocusedField('message');
                        hideSuggestions();
                    },
                    onBlur: () => setFocusedField(field => ((field === 'message') ? undefined : field)),
                },
                message_input_hint: { visible: !message.length, caption: '${catalog.gift_wrapping_new.message_hint}' },
                message_from: { visible: faceShown, caption: t('catalog.gift_wrapping_new.message_from', userName, { name: userName }) },
                show_face_checkbox: { visible: isModerator, selected: showFace, onPointerTap: () => setShowFace(!showFace) },
                show_face_checkbox_title: { visible: isModerator },
                product_image: { children: preview.texture && (
                    <Box layout={CENTRED}>
                        <pixiSprite
                            texture={preview.texture}
                            width={preview.width}
                            height={preview.height}
                            layout={{}}
                        />
                    </Box>
                ) },
                pick_box_title: { caption: boxTitle },
                pick_box_price_title: { caption: priceTitle },
                small_coin: { visible: !isDefaultBox },
                box_prev: { onPointerTap: () => select(selection.box - 1, selection.ribbon) },
                box_next: { onPointerTap: () => select(selection.box + 1, selection.ribbon) },
                pick_ribbon_title: { caption: ribbonTitle, alpha: ribbonBlend },
                ribbon_prev: { alpha: ribbonBlend, disabled: !ribbonEnabled, onPointerTap: () => ribbonEnabled && select(selection.box, selection.ribbon - 1) },
                ribbon_next: { alpha: ribbonBlend, disabled: !ribbonEnabled, onPointerTap: () => ribbonEnabled && select(selection.box, selection.ribbon + 1) },
                box_color_title: { alpha: colourBlend },
                color_picker_container: { alpha: colourBlend, disabled: !colourEnabled },
                color_grid: { items: swatches },
                give_gift_button: { disabled: !giveGiftEnabled, onPointerTap: onGiveGift },
                cancel_link_region: { onPointerTap: onCancel },
            }}
        />
    );
};
