/**
 * The avatar editor window (`AvatarEditorView`): `AvatarEditorContent` embedded in
 * `AvatarEditorFrame`. The effects tab is `useAvatarEditorEffects`, the NFT outfits
 * `useAvatarEditorNfts`, `save` `useAvatarEditorSave`.
 */
import { AvatarEditorCategory, AvatarFigurePartType, AvatarGenderType, RoomId } from '@nitrodevco/nitro-api';
import { useEffect, useMemo, useRef, useState } from 'react';

import { closeAvatarEditorEffect, hasAvatarEditorInvalidClubItems, hasAvatarEditorInvalidSellableItems, markAvatarEditorInitialised, openClubCenter, requestAvatarEditorData, returnAvatarEditorFromBooth, saveWardrobeOutfit, stripAvatarEditorClubItems, stripAvatarEditorInvalidSellableItems } from '#base/commands';
import { RoomPreviewer, RoomPreviewerHandle } from '#base/components';
import { DEFAULT_WARDROBE_SLOTS, useAvatarEditorActions, useAvatarEditorStore, WARDROBE_SLOTS_KEY } from '#base/context/avatar-editor';
import { useWebSocketContext } from '#base/context/communication';
import { useConfigBoolean, useConfigValue, useWindowParams } from '#base/context/system';
import { useOwnClubLevel, useOwnUserFigure, useOwnUserGender, useUserStore } from '#base/context/user';
import { AvatarEditorColorData, AvatarEditorPartData, useAvatarEditorData, useDeferredMount, usePartThumbnailLifetime, useWindowVisibility } from '#base/hooks';
import { findTemplateChild, TemplateBindings, TemplateItem, TemplateWindow, TemplateWindows, ThemeImage, useTemplate } from '#base/theme';
import { firstSelectableColorId } from '#base/utils';

import { AvatarEditorOutfitImage } from './AvatarEditorOutfitImage';
import { AvatarEditorPartImage } from './AvatarEditorPartImage';
import { AvatarEditorWardrobe } from './AvatarEditorWardrobe';
import { useAvatarEditorEffects } from './useAvatarEditorEffects';
import { useAvatarEditorNfts } from './useAvatarEditorNfts';
import { useAvatarEditorSave } from './useAvatarEditorSave';

const LIBRARY = 'habbo-avatar-editor-com';

/** The booth's editor shows these tabs only. */
const BOOTH_CATEGORIES: readonly AvatarEditorCategory[] = [ AvatarEditorCategory.Torso, AvatarEditorCategory.Legs ];

/** The tabs in `mainTabs`' order; effects and misc are each behind a setting. */
const CATEGORIES: readonly { category: AvatarEditorCategory; setting?: string }[] = [
    { category: AvatarEditorCategory.Generic },
    { category: AvatarEditorCategory.Head },
    { category: AvatarEditorCategory.Torso },
    { category: AvatarEditorCategory.Legs },
    { category: AvatarEditorCategory.Misc, setting: 'clothing.misc.tab.enabled' },
    { category: AvatarEditorCategory.HotLooks },
    { category: AvatarEditorCategory.Effects, setting: 'effects.in.avatar.editor' },
    { category: AvatarEditorCategory.Nfts },
];

/** Each category's sub tabs (`<category>_content`'s regions) and the set type each switches to. */
const CATEGORY_TABS: Partial<Record<AvatarEditorCategory, readonly { tab: string; setType: AvatarFigurePartType }[]>> = {
    [AvatarEditorCategory.Head]: [
        { tab: 'tab_hair', setType: AvatarFigurePartType.Hair },
        { tab: 'tab_hat', setType: AvatarFigurePartType.HeadAccessory },
        { tab: 'tab_accessories', setType: AvatarFigurePartType.HeadAccessoryExtra },
        { tab: 'tab_eyewear', setType: AvatarFigurePartType.EyeAccessory },
        { tab: 'tab_masks', setType: AvatarFigurePartType.FaceAccessory },
    ],
    [AvatarEditorCategory.Torso]: [
        { tab: 'tab_shirt', setType: AvatarFigurePartType.Chest },
        { tab: 'tab_prints', setType: AvatarFigurePartType.ChestPrint },
        { tab: 'tab_jacket', setType: AvatarFigurePartType.CoatChest },
        { tab: 'tab_accessories', setType: AvatarFigurePartType.ChestAccessory },
    ],
    [AvatarEditorCategory.Legs]: [
        { tab: 'tab_pants', setType: AvatarFigurePartType.Legs },
        { tab: 'tab_shoes', setType: AvatarFigurePartType.Shoes },
        { tab: 'tab_belts', setType: AvatarFigurePartType.WaistAccessory },
    ],
    [AvatarEditorCategory.Misc]: [
        { tab: 'tab_pets', setType: AvatarFigurePartType.Pet },
        { tab: 'tab_misc', setType: AvatarFigurePartType.Misc },
    ],
};

const GENDER_TABS: readonly { tab: string; gender: AvatarGenderType; icon: string }[] = [
    { tab: 'tab_boy', gender: AvatarGenderType.Male, icon: 'avatar_editor_tabs_gender_male' },
    { tab: 'tab_girl', gender: AvatarGenderType.Female, icon: 'avatar_editor_tabs_gender_female' },
];

/** Each sub tab's art, as the layout names it without its `_off`. */
const SUB_TAB_ICONS: Record<string, string> = {
    'head/tab_hair': 'avatar_editor_tabs_head_hair',
    'head/tab_hat': 'avatar_editor_tabs_head_hats',
    'head/tab_accessories': 'avatar_editor_tabs_head_accessories',
    'head/tab_eyewear': 'avatar_editor_tabs_head_eyewear',
    'head/tab_masks': 'avatar_editor_tabs_head_face_accessories',
    'torso/tab_shirt': 'avatar_editor_tabs_top_shirt',
    'torso/tab_prints': 'avatar_editor_tabs_top_prints',
    'torso/tab_jacket': 'avatar_editor_tabs_top_jacket',
    'torso/tab_accessories': 'avatar_editor_tabs_top_accessories',
    'legs/tab_pants': 'avatar_editor_tabs_bottom_trousers',
    'legs/tab_shoes': 'avatar_editor_tabs_bottom_shoes',
    'legs/tab_belts': 'avatar_editor_tabs_bottom_accessories',
    'misc/tab_pets': 'avatar_editor_tabs_icon_misc_pets',
    'misc/tab_misc': 'avatar_editor_tabs_icon_misc_misc',
};

const subTabAsset = (icon: string, active: boolean) => `habbo-window-manager-com-${icon}${active ? '' : '_off'}`;

/** The colour cell's swatch and its two borders. */
const COLOR_ASSET = 'habbo-window-manager-com-avatar_editor_editor_clr_13x21_2';
const COLOR_BORDER_SELECTED = 'habbo-window-manager-com-avatar_editor_editor_clr_13x21_3';
const COLOR_BORDER = 'habbo-window-manager-com-avatar_editor_editor_clr_13x21_1';

/** The highlight's blend under the pointer. */
const HOVER_ALPHA = 0.5;

/** Two palettes share the parts grid's width, this far apart. */
const PALETTE_GAP = 10;

/** The frame's `maincontent` sits 33 down with 2 under it. */
const FRAME_CHROME_HEIGHT = 35;

/**
 * Flash draws `avatarWidget`'s preview at zoom 2 and offset -65 / -30, with the object's location at
 * the canvas centre. The port renders the room at scale 2 into the widget, so the feet are held
 * where that centre lands.
 */
const AVATAR_WIDGET_WIDTH = 125;
const AVATAR_WIDGET_HEIGHT = 210;
const AVATAR_WIDGET_ZOOM = 2;
const AVATAR_WIDGET_OFFSET_X = -65;
const AVATAR_WIDGET_OFFSET_Y = -30;
const AVATAR_ANCHOR = {
    x: ((AVATAR_WIDGET_ZOOM * AVATAR_WIDGET_WIDTH) / 2) + AVATAR_WIDGET_OFFSET_X,
    y: ((AVATAR_WIDGET_ZOOM * AVATAR_WIDGET_HEIGHT) / 2) + AVATAR_WIDGET_OFFSET_Y,
};

/** The wardrobe layout's width, and the side's width when it is empty. */
const WARDROBE_WIDTH = 182;
const EMPTY_SIDE_WIDTH = 1;

/** The grid's last thumb, its icon and a hover id no part has. */
const GET_MORE = 'GET_MORE';
const GET_MORE_ICON = 'habbo-window-manager-com-camera_zoom_in';
const GET_MORE_ID = -2;
const OFFICIAL_SELLABLE_SUPPORT = true;

const DEFAULT_FIGURES: Partial<Record<AvatarGenderType, string>> = {
    [AvatarGenderType.Male]: 'hr-100.hd-180-7.ch-215-66.lg-270-79.sh-305-62.ha-1002-70.wa-2007',
    [AvatarGenderType.Female]: 'hr-515-33.hd-600-1.ch-635-70.lg-716-66-62.sh-735-68',
};

export const AvatarEditor = () => {
    const name = useUserStore(x => x.name);
    const ownFigure = useOwnUserFigure();
    const ownGender = useOwnUserGender();
    const clubLevel = useOwnClubLevel();
    const { clothingChange } = useWindowParams('avatar_editor');
    const activeCategory = useAvatarEditorStore(x => x.activeCategory);
    const activeSubType = useAvatarEditorStore(x => x.activeSubType);
    const wardrobeVisible = useAvatarEditorStore(x => x.wardrobeVisible);
    const wardrobe = useAvatarEditorStore(x => x.wardrobe);
    const figure = useAvatarEditorStore(x => x.figure);
    const figureParts = useAvatarEditorStore(x => x.parts);
    const gender = useAvatarEditorStore(x => x.gender);
    const avatarEffectType = useAvatarEditorStore(x => x.avatarEffectType);
    const figureSetIds = useAvatarEditorStore(x => x.figureSetIds);
    const activeSetType = activeSubType[activeCategory];
    const { setActiveCategory, setActiveSubType, setWardrobeVisible, setWardrobeSlot, loadFigure, setPart, removePart, setColors, setGender, lendToBooth } = useAvatarEditorActions();
    const hotLooks = useAvatarEditorStore(x => x.hotLooks);
    const outfitTemplate = useTemplate(`${LIBRARY}/Outfit`);
    const contentTemplate = useTemplate(`${LIBRARY}/AvatarEditorContent`);
    // Some 600 display objects, which held the room and the pointer up for 100 ms when built in one go.
    const isContentDrawn = useDeferredMount(!!contentTemplate);
    const zoom = useConfigBoolean('zoom.enabled');
    const { parts, palettes } = useAvatarEditorData(activeSetType);
    const { hide } = useWindowVisibility('avatar_editor');
    const miscEnabled = useConfigBoolean('clothing.misc.tab.enabled');
    const effectsEnabled = useConfigBoolean('effects.in.avatar.editor');
    const maxWardrobeSlots = useConfigValue<number>(WARDROBE_SLOTS_KEY) ?? DEFAULT_WARDROBE_SLOTS;
    // Unset is on: the official hotel shows the `GET_MORE` thumb, and this one leaves the key unset.
    const sellableSupport = useConfigBoolean('avatareditor.support.sellablefurni', OFFICIAL_SELLABLE_SUPPORT);
    const [ hoveredTab, setHoveredTab ] = useState<string | null>(null);
    const [ hoveredPart, setHoveredPart ] = useState<number | null>(null);
    const [ hoveredColor, setHoveredColor ] = useState<string | null>(null);
    // The room previewer once its room exists: the content template, and the previewer in it, mount after the window.
    const [ previewer, setPreviewer ] = useState<RoomPreviewerHandle | null>(null);
    const { send } = useWebSocketContext();
    const frame = useMemo(() => ({
        id: 'avatarEditor',
        defaultPosition: { x: 100, y: 30 },
        // Club items the user may not wear are taken off before it closes.
        onClose: () => {
            if (hasAvatarEditorInvalidClubItems(clubLevel)) stripAvatarEditorClubItems(clubLevel);

            hide();
        },
    }), [ hide, clubLevel ]);

    usePartThumbnailLifetime();
    // The effects tab is the one shown only while it is enabled (`shownCategory` falls back otherwise).
    const effectsTab = useAvatarEditorEffects(effectsEnabled && (activeCategory === AvatarEditorCategory.Effects));
    const nfts = useAvatarEditorNfts(outfitTemplate, zoom);
    const { saveLocked, saveFigure, openClothesPage } = useAvatarEditorSave(hide, effectsTab.save);

    const changeGender = (next: AvatarGenderType) => {
        if (next === gender) return;

        setGender(next);
        loadFigure(DEFAULT_FIGURES[next] ?? '', next);
    };

    /** A part above the user's club level is not put on; the club centre opens instead. */
    const selectPart = (part: AvatarEditorPartData) => {
        if (part.disabled) {
            openClubCenter(send);

            return;
        }

        if (part.id === -1) {
            removePart(activeSetType);

            return;
        }

        setPart(activeSetType, part.id, figureParts[activeSetType]?.colorIds ?? [ firstSelectableColorId(activeSetType, clubLevel) ]);
    };

    /** As `selectPart`, for a colour. */
    const selectColor = (color: AvatarEditorColorData, layer: number) => {
        if (color.disabled) {
            openClubCenter(send);

            return;
        }

        const colorIds = [ ...(figureParts[activeSetType]?.colorIds ?? []) ];

        colorIds[layer] = color.id;
        setColors(activeSetType, colorIds);
    };

    /** Puts the current look into the slot. Server slots are 1-based. */
    const saveWardrobeSlot = (index: number) => {
        if (!figure) return;

        saveWardrobeOutfit(send, index + 1, figure, gender);
        setWardrobeSlot(index, { figure, gender });
    };

    // Run as a look is loaded or the club level or owned clothes change: club items above the club
    // level and sellable items the user does not own are taken off.
    useEffect(() => {
        if (hasAvatarEditorInvalidClubItems(clubLevel)) stripAvatarEditorClubItems(clubLevel);
        if (hasAvatarEditorInvalidSellableItems()) stripAvatarEditorInvalidSellableItems(clubLevel);
    }, [ figure, clubLevel, figureSetIds ]);

    // The previewed avatar follows every edit and the effect it wears (re-dressed in place, not re-added).
    useEffect(() => {
        if (figure) previewer?.updateAvatar(figure, gender, avatarEffectType);
    }, [ previewer, figure, gender, avatarEffectType ]);

    // Runs however the window goes.
    useEffect(() => () => closeAvatarEditorEffect(), []);

    // A booth brings its own outfit; loading it here keeps the editing figure something only the
    // editor sets. Flash makes the booth's editor anew each time, on the torso tab, so the main
    // editor's own look is set aside until it opens again.
    useEffect(() => {
        if (!clothingChange) return;

        lendToBooth();
        setActiveCategory(AvatarEditorCategory.Torso);
        loadFigure(clothingChange.figure, clothingChange.gender, true);
    }, [ clothingChange?.objectId, clothingChange?.figure, clothingChange?.gender ]);

    // Loads the user's look as the editor opens.
    // - Once the server has named a worn NFT outfit (any token id, the empty one too, until the next
    //   save), only the fallback look is loaded, and an empty fallback loads nothing, so a change
    //   left unsaved is still there when the editor opens again. A save clears the token, and every
    //   later opening loads the session's look (as on the official hotel).
    // - Only once an opening: the editor does not listen to the user's figure, so a figure update
    //   while it is open (a booth, a mannequin) leaves the look being edited alone.
    // - The editor can mount before the user's info arrives, so an opening with an empty figure does
    //   not count.
    // - After a booth the main editor gets its own look back first. The booth's
    //   `GetSelectedNftWardrobe` answer reaches the main editor too, so the token it names counts
    //   here as well. A main editor that never opened before the booth starts on the user's look.
    const ownLoaded = useRef(false);

    useEffect(() => {
        if (clothingChange) {
            ownLoaded.current = false;

            return;
        }

        if (!ownFigure && !ownGender) return;

        if (ownLoaded.current) return;

        ownLoaded.current = !!ownFigure;

        if (!returnAvatarEditorFromBooth()) return;

        loadFigure(ownFigure || DEFAULT_FIGURES[ownGender] || '', ownGender, true);
    }, [ ownFigure, ownGender, !!clothingChange ]);

    // The main editor asks once a session, since closing only hides it. The booth's editor is
    // disposed on close, so it asks on every opening, and without hot looks, as it has the torso and
    // legs tabs only.
    useEffect(() => {
        if (!clothingChange && !markAvatarEditorInitialised()) return;

        requestAvatarEditorData(send, !!clothingChange);
    }, [ !!clothingChange ]);

    /**
     * The look follows the tab while an NFT outfit is worn or picked (`useAvatarEditorNfts`). The
     * NFT tab closes the side content.
     */
    const selectCategory = (category: AvatarEditorCategory) => {
        if (category === shownCategory) return;

        setActiveCategory(category);

        if (category === AvatarEditorCategory.Nfts) setWardrobeVisible(false);

        nfts.followCategory(category);
    };

    const categories = CATEGORIES.filter(({ category }) => {
        if (clothingChange) return BOOTH_CATEGORIES.includes(category);
        if (category === AvatarEditorCategory.Misc) return miscEnabled;
        if (category === AvatarEditorCategory.Effects) return effectsEnabled;

        return true;
    }).map(({ category }) => category);
    // A category whose tab is gone falls back to the first.
    const shownCategory = categories.includes(activeCategory) ? activeCategory : categories[0];
    // Effects use the parts' grid too.
    const showGrid = (shownCategory !== AvatarEditorCategory.HotLooks) && (shownCategory !== AvatarEditorCategory.Nfts);
    const effectsShown = shownCategory === AvatarEditorCategory.Effects;
    // The content reaches `sideContainer`'s right edge (the wardrobe's width with it, 1 with nothing
    // in it), so the name banner ends where the frame's right border begins.
    const sideContainerX = (contentTemplate && findTemplateChild(contentTemplate.elements, 'sideContainer')?.x) ?? 0;
    // The booth's editor has no side content, so no wardrobe.
    const sideShown = wardrobeVisible && !clothingChange;
    const contentWidth = sideContainerX + (sideShown ? WARDROBE_WIDTH : EMPTY_SIDE_WIDTH);

    // The looks of the gender being edited. The button is enabled for a real look, and a press puts
    // the look on.
    const hotLookItems: TemplateItem[] = outfitTemplate
        ? hotLooks.filter(look => look && (look.gender === gender)).map((look, index) => ({
                key: String(index),
                from: outfitTemplate,
                bindings: {
                    '': { onPointerTap: () => look?.figure && loadFigure(look.figure, look.gender) },
                    button: { disabled: !look?.figure },
                    outfit_gradient: { visible: false },
                    bitmap: { children: look?.figure && (
                        <AvatarEditorOutfitImage
                            figure={look.figure}
                            gender={look.gender}
                            zoom={zoom}
                        />
                    ) },
                },
            }))
        : [];

    const viewBindings: TemplateBindings = {
        avatar_name: { caption: name },
        // Hidden as in Flash, so its click is out of reach and `premium.name.change.enabled` is not
        // read. The paid name change opens from the own profile's `change_own_name`.
        avatar_name_change: { visible: false },
        wardrobe: { disabled: shownCategory === AvatarEditorCategory.Nfts, onPointerTap: () => setWardrobeVisible(!wardrobeVisible) },
        wardrobeButtonContainer: { visible: !clothingChange },
        sideContainer: {
            children: sideShown && (
                <AvatarEditorWardrobe
                    slots={wardrobe}
                    slotCount={maxWardrobeSlots}
                    onSave={saveWardrobeSlot}
                    onLoad={(index, outfit) => loadFigure(outfit.figure, outfit.gender)}
                />
            ),
        },

        mainTabs: {
            items: categories.map(category => ({
                key: category,
                from: `mainTabs/${category}`,
                bindings: { '': { selected: category === shownCategory, onPointerTap: () => selectCategory(category) } },
            })),
        },

        ...Object.fromEntries(GENDER_TABS.map(({ tab, gender: tabGender }) => [ `generic_content/${tab}`, {
            onPointerTap: () => changeGender(tabGender),
            onPointerOver: () => setHoveredTab(`generic/${tab}`),
            onPointerOut: () => setHoveredTab(null),
        } ])),
        ...Object.fromEntries(GENDER_TABS.map(({ tab, gender: tabGender, icon }) => [ `generic_content/${tab}/#BITMAP`, { asset: subTabAsset(icon, (gender === tabGender) || (hoveredTab === `generic/${tab}`)) } ])),

        ...nfts.bindings,
        'hotlooks_content/hotlooks': { items: hotLookItems },

        ...effectsTab.paramBindings,
        grid_container: { visible: showGrid },
    };

    for (const category of CATEGORIES) viewBindings[`contentArea/${category.category}_content`] = { visible: category.category === shownCategory };

    for (const [ category, tabs ] of Object.entries(CATEGORY_TABS)) {
        for (const { tab, setType } of tabs) {
            const key = `${category}/${tab}`;

            viewBindings[`${category}_content/${tab}`] = {
                onPointerTap: () => setActiveSubType(setType),
                onPointerOver: () => setHoveredTab(key),
                onPointerOut: () => setHoveredTab(null),
            };
            viewBindings[`${category}_content/${tab}/#BITMAP`] = { asset: subTabAsset(SUB_TAB_ICONS[key], (activeSetType === setType) || (hoveredTab === key)) };
        }
    }

    const thumbs: TemplateItem[] = parts.map(part => ({
        key: String(part.id),
        from: 'thumb_template',
        bindings: {
            '': {
                onPointerTap: () => selectPart(part),
                onPointerOver: () => setHoveredPart(part.id),
                onPointerOut: () => setHoveredPart(current => ((current === part.id) ? null : current)),
            },
            '#BG_COLOR': { visible: part.selected || (hoveredPart === part.id), alpha: part.selected ? 1 : HOVER_ALPHA },
            bitmap: {
                children: (
                    <AvatarEditorPartImage
                        part={part}
                        setType={activeSetType}
                        colors={part.partColors}
                        usesColors={part.usesColors}
                        isClear={part.isClear}
                        disabled={part.disabled}
                    />
                ),
            },
            '#CLUB_ICON': { visible: part.isClub },
            '#SELLABLE_ICON': { visible: part.isSellable },
        },
    }));

    const paletteItems = (layer: number): TemplateItem[] => (palettes[layer] ?? []).map((color) => {
        const key = `${layer}/${color.id}`;

        return {
            key: String(color.id),
            from: 'palette_template',
            bindings: {
                '': {
                    onPointerTap: () => selectColor(color, layer),
                    onPointerOver: () => setHoveredColor(key),
                    onPointerOut: () => setHoveredColor(current => ((current === key) ? null : current)),
                },
                '#COLOR_IMAGE': { asset: COLOR_ASSET, color: color.partColor.rgb },
                '#BORDER': { asset: (color.selected || (hoveredColor === key)) ? COLOR_BORDER_SELECTED : COLOR_BORDER },
                '#CLUB_ICON': { visible: color.isClub },
            },
        };
    });

    // The last thumb; a click opens the clothes page.
    if (sellableSupport) {
        thumbs.push({
            key: GET_MORE,
            from: 'thumb_template',
            bindings: {
                '': {
                    onPointerTap: openClothesPage,
                    onPointerOver: () => setHoveredPart(GET_MORE_ID),
                    onPointerOut: () => setHoveredPart(current => ((current === GET_MORE_ID) ? null : current)),
                },
                '#BG_COLOR': { visible: hoveredPart === GET_MORE_ID, alpha: HOVER_ALPHA },
                // Flash copies the icon unscaled into the bitmap's centre; the layout's bitmap
                // stretches.
                bitmap: {
                    children: (
                        <ThemeImage
                            src={GET_MORE_ICON}
                            bitmap={{ stretchedX: false, stretchedY: false, pivot: 'center' }}
                            layout={{ position: 'absolute', left: 0, width: '100%', top: 0, height: '100%' }}
                        />
                    ),
                },
                '#CLUB_ICON': { visible: false },
                '#SELLABLE_ICON': { visible: false },
            },
        });
    }

    const hasParts = thumbs.length > 0;
    // No palettes without parts.
    const layers = parts.length ? palettes.length : 0;
    // Flash refills the grids each time a category, sub tab or gender is shown, so they start at the
    // top.
    const gridScrollKey = `${shownCategory}/${activeSetType}/${gender}`;

    const bindings: TemplateBindings = {
        ...viewBindings,
        thumbs: { visible: hasParts, items: thumbs, scrollResetKey: gridScrollKey },
        palette0: { visible: layers > 0, items: paletteItems(0), scrollResetKey: gridScrollKey },
        palette1: { visible: layers > 1, items: paletteItems(1), scrollResetKey: gridScrollKey },
        content_title: { visible: !hasParts },
        content_notification: { visible: !hasParts },
        ...(effectsShown && {
            thumbs: { visible: effectsTab.hasEffects, items: effectsTab.thumbs, scrollResetKey: gridScrollKey },
            palette0: { visible: false },
            palette1: { visible: false },
            content_title: { visible: !effectsTab.hasEffects },
            content_notification: { visible: !effectsTab.hasEffects },
        }),
        avatarWidget: {
            children: (
                <RoomPreviewer
                    onReady={setPreviewer}
                    roomId={RoomId.TEMP_ROOM_AVATAR_EDITOR}
                    scale={AVATAR_WIDGET_ZOOM}
                    anchor={AVATAR_ANCHOR}
                    disposesRoom
                    layout={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
                />
            ),
        },
        rotate_avatar: { onPointerTap: () => previewer?.rotateAvatar() },
        save: { disabled: saveLocked, onPointerTap: saveFigure },
    };

    const arrange = ({ find }: TemplateWindows) => {
        find('sideContainer')?.setWidth(sideShown ? WARDROBE_WIDTH : EMPTY_SIDE_WIDTH);

        const grid = find('thumbs');
        const first = find('palette0');
        const second = find('palette1');

        if (!grid || !first || !second) return;

        if (layers === 1) {
            first.setWidth(grid.width);
        } else if (layers > 1) {
            const width = Math.trunc((grid.width - PALETTE_GAP) / 2);

            first.setWidth(width);
            second.setWidth(width);
            second.setX(first.x + first.width + PALETTE_GAP);
        }
    };

    // The frame is sized from the content's layout, so it waits for it.
    if (!contentTemplate || !isContentDrawn) return null;

    return (
        <TemplateWindow
            id={`${LIBRARY}/AvatarEditorFrame`}
            frame={frame}
            width={contentWidth}
            height={contentTemplate.height + FRAME_CHROME_HEIGHT}
            bindings={{
                // The booth names its editor.
                ...(clothingChange ? { '': { caption: '${widget.furni.clothingchange.editor.title}' } } : {}),
                maincontent: {
                    children: (
                        <TemplateWindow
                            id={`${LIBRARY}/AvatarEditorContent`}
                            width={contentWidth}
                            bindings={bindings}
                            arrange={arrange}
                        />
                    ),
                },
            }}
        />
    );
};
