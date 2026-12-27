import { Texture } from 'pixi.js';
import { useState } from 'react';

import { useGroupBadgeImageUrl, useTranslation } from '#base/context/system';
import { findTemplateChild, LayoutImage, TemplateBindings, TemplateItem, TemplateWindow, TemplateWindows, ThemeImage, useTemplate } from '#base/theme';
import { GetFriendlyTime } from '#base/utils';
import { LimitedItemPreviewOverlayView } from '#base/views/shared/LimitedItemPreviewOverlayView';

import type { ClientModuleMenuButton } from '../object-menu/useClientModuleMenuButtons';

/** `PickupMode` values the pickup button reads. */
const PICKUP_NONE = 0;
const PICKUP_FULL = 2;

/**
 * The picture's window is at most this high; no picture is a blank this high (`height_min` lifts it
 * to 45).
 */
const MAX_IMAGE_HEIGHT = 200;
const NO_IMAGE_HEIGHT = 40;

/** `nft_indicator` is this high while it shows, and 0 while it does not. */
const NFT_INDICATOR_HEIGHT = 22;

/**
 * The border's tint and the spacers' colour, by whose the furni is. The border's is `0xRRGGBB`; a
 * spacer's is `0xAARRGGBB`, and without the alpha byte it would be fully transparent.
 */
const KIND_COLORS = {
    builders_club: { border: 0x331c00, spacer: 0xff543d18 },
    temporary: { border: 0x142b44, spacer: 0xff2f4c6b },
    user: { border: 0x3d3d3d, spacer: 0xff333333 },
};

const SPACERS = [ 'images_spacer', 'owner_spacer', 'group_details_spacer', 'furni_details_spacer' ];

/** Which furni view to show, by the furni's extra param, each on a layout of its own. */
export type InfostandFurniVariant = 'furni' | 'jukebox' | 'songdisk' | 'crackable';

const VARIANT_TEMPLATES: Record<InfostandFurniVariant, string> = {
    furni: 'habbo-room-ui-com/furni_view',
    jukebox: 'habbo-room-ui-com/jukebox_view',
    songdisk: 'habbo-room-ui-com/songdisk_view',
    crackable: 'habbo-room-ui-com/crackable_furni_view',
};

/** One branding key and its value. */
const BRANDING_ELEMENT_TEMPLATE = 'habbo-room-ui-com/furni_view_branding_element';

/** Everything the furni infostand shows, worked out by its component. */
export interface InfostandFurniDetails {
    variant: InfostandFurniVariant;
    /** The room object's id, as the room has it. */
    objectId: number;
    kind: 'floor' | 'wall';
    /** The furnidata id, -1 when the furnidata has none for it. */
    typeId: number;
    name: string;
    /** The furnidata's description; a poster's is `poster_<id>_desc`. */
    description: string;
    className: string;
    isNft: boolean;
    /** Builders club and temporary furni name their catalogue rather than a person. */
    ownerKind: 'user' | 'builders_club' | 'temporary';
    ownerId: number;
    ownerName: string;
    /** Seconds left on your own rental, or -1. */
    expiration: number;
    group: { name: string; badge: string } | undefined;
    uniqueSerial: { number: number; series: number } | undefined;
    chest: { name: string; contents: string; isCoins: boolean; isWiredEnabled: boolean; isLocked: boolean } | undefined;
    /** `undefined` without security level 5, when there are no custom variables to show. */
    customVariables: { name: string; value: string }[] | undefined;
    /** Staff see the object id and a branded furni's settings. */
    staffDetails: { id: number; branding: { key: string; value: string }[] } | undefined;
    crackable: { hits: number; target: number } | undefined;
    jukebox: { playing: boolean; songName: string; creator: string } | undefined;
    songDisk: { songName: string; creator: string } | undefined;
    /** `bc_place_button`: another of it can be placed from the Builders Club. */
    canPlaceMore: boolean;
    canBuy: boolean;
    canRent: boolean;
    /** `extend_button`: your own rental whose type's rent offer can extend it. */
    canExtend: boolean;
    /** `buyout_button`: your own rental whose type's purchase offer can buy it out. */
    canBuyout: boolean;
}

export interface InfostandFurniViewProps {
    details: InfostandFurniDetails;
    /** None until it is drawn. */
    texture: Texture | undefined;
    canMove: boolean;
    canRotate: boolean;
    canUse: boolean;
    /** The `wired_inspect` button: the wired menu's inspection of this furni. */
    canWiredInspect: boolean;
    pickupMode: number;
    canSaveBranding: boolean;
    /** The `recolor` button: a recolorable floor furni, for a room owner or controller. */
    canRecolor: boolean;
    onRecolor: () => void;
    /** The `label_settings` button: a WIRED label, for whoever may modify the room's wired. */
    canLabelSettings: boolean;
    onLabelSettings: () => void;
    /**
     * The `relink` button: your own floor furni whose furnidata says `canrelink`, captioned
     * `teleport.relink`.
     */
    canRelink: boolean;
    onRelink: () => void;
    /** Whether `button_list` has any button to show, client modules' included. */
    buttonsVisible: boolean;
    /** Not Flash's: client modules' buttons (`api.contextMenu`, menu `furni`), after the client's own in `button_list`. */
    moduleButtons?: readonly ClientModuleMenuButton[];
    onMove: () => void;
    onRotate: () => void;
    onPickup: () => void;
    onUse: () => void;
    onWiredInspect: () => void;
    onPlaceMore: () => void;
    onBuy: () => void;
    onRent: () => void;
    /** Opens the rent confirmation. */
    onExtend: () => void;
    onBuyout: () => void;
    onOpenOwner: () => void;
    onOpenGroup: () => void;
    onSaveBranding: (values: { key: string; value: string }[]) => void;
    /** Every variable's value as its field holds it. */
    onSetCustomVariables: (values: { name: string; value: string }[]) => void;
    onClose: () => void;
}

/**
 * The furniture infostand and its jukebox, song disk and crackable variants (`InfoStandFurniView`).
 * A variant's layout lacks some windows, and a binding for a missing window binds nothing.
 *
 * None of the four layouts has a `description_text`, so Flash shows no description, and neither does
 * this; a theme's layout that has one gets the text.
 *
 * Not Flash's: the window's template context says which furni it shows (`docs/template-patches.md`),
 * so a theme can add a line of its own.
 *
 * Not ported: the `rarity_item_overlay_widget`. The theme has no such widget, so its container stays
 * hidden.
 */
export const InfostandFurniView = ({ details, texture, canMove, canRotate, canUse, canWiredInspect, canRecolor, onRecolor, canLabelSettings, onLabelSettings, canRelink, onRelink, pickupMode, canSaveBranding, buttonsVisible, moduleButtons = [], onMove, onRotate, onPickup, onUse, onWiredInspect, onPlaceMore, onBuy, onRent, onExtend, onBuyout, onOpenOwner, onOpenGroup, onSaveBranding, onSetCustomVariables, onClose }: InfostandFurniViewProps) => {
    const t = useTranslation();
    const groupBadgeUrl = useGroupBadgeImageUrl();
    const template = useTemplate(VARIANT_TEMPLATES[details.variant]);
    const brandingTemplate = useTemplate(BRANDING_ELEMENT_TEMPLATE);
    // Branding and custom variable edits are kept per furni id, so another furni starts from its own values.
    const [ branding, setBranding ] = useState<{ id: number; values: { key: string; value: string }[] } | undefined>(undefined);
    const [ customValues, setCustomValues ] = useState<{ id: number; values: Record<string, string> } | undefined>(undefined);
    // `onOwnerRegion`: `owner_link` is icon style 21, and 22 while the pointer is over the region.
    const [ ownerHovered, setOwnerHovered ] = useState(false);

    const staffId = details.staffDetails?.id ?? -1;
    const brandingValues = (details.staffDetails && (branding?.id === staffId)) ? branding.values : (details.staffDetails?.branding ?? []);
    const editedValues = (customValues?.id === staffId) ? customValues.values : {};
    const customVariables = (details.customVariables ?? []).map(variable => ({ name: variable.name, value: editedValues[variable.name] ?? variable.value }));
    const colors = KIND_COLORS[details.ownerKind];
    const imageHeight = texture ? Math.min(texture.height, MAX_IMAGE_HEIGHT) : NO_IMAGE_HEIGHT;
    // A Builders Club or temporary furni always names its catalogue.
    const showsOwner = (details.ownerKind !== 'user') || (details.ownerId !== 0);
    const ownerName = (details.ownerKind === 'builders_club')
        ? t('builder.catalog.title')
        : ((details.ownerKind === 'temporary') ? t('temp.catalog.title') : details.ownerName);
    const showsPurchaseButtons = details.canPlaceMore || details.canBuy || details.canRent || details.canExtend || details.canBuyout;
    const isStaff = !!details.staffDetails;
    const hasBranding = isStaff && !!brandingValues.length;

    // `variable_list`'s first row is the prototype, cloned per variable.
    const variableRow = template ? findTemplateChild(template.elements, 'variable_list')?.children[0] : undefined;
    const variableItems: TemplateItem[] = variableRow
        ? customVariables.map(variable => ({
                key: variable.name,
                from: variableRow,
                bindings: {
                    name: { caption: variable.name },
                    value: {
                        caption: variable.value,
                        onChange: value => setCustomValues({ id: staffId, values: { ...editedValues, [variable.name]: value } }),
                    },
                },
            }))
        : [];

    const brandingItems: TemplateItem[] = (brandingTemplate && hasBranding)
        ? brandingValues.map((entry, index) => ({
                key: `branding_${entry.key}`,
                from: brandingTemplate,
                bindings: {
                    element_name: { caption: entry.key },
                    element_value: {
                        caption: entry.value,
                        onChange: value => setBranding({ id: staffId, values: brandingValues.map((other, i) => ((i === index) ? { ...other, value } : other)) }),
                    },
                },
            }))
        : [];

    const track = details.jukebox
        ? { name: details.jukebox.playing ? details.jukebox.songName : '', creator: details.jukebox.playing ? details.jukebox.creator : '' }
        : (details.songDisk ? { name: details.songDisk.songName, creator: details.songDisk.creator } : undefined);

    const bindings: TemplateBindings = {
        info_border: { color: colors.border },
        'info_border/#close': { onPointerTap: onClose },
        name_text: { caption: details.name },
        description_text: { caption: details.description },
        name_extra_text: { visible: !!details.chest?.name.length, caption: details.chest?.name ?? '' },
        wired_chest_elements: { visible: !!details.chest?.isWiredEnabled },
        locked_icon: { visible: !!details.chest?.isLocked },
        chest_item_count: {
            visible: !!details.chest,
            caption: details.chest ? t(details.chest.isCoins ? 'infostand.chest_contents.coin' : 'infostand.chest_contents.furni', '', { amount: details.chest.contents }) : '',
        },
        image: {
            children: texture && (
                <ThemeImage
                    texture={texture}
                    bitmap={{ pivot: 'center', stretchedX: false, stretchedY: false }}
                    layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}
                />
            ),
        },
        unique_item_background_container: { visible: !!details.uniqueSerial },
        unique_item_overlay_container: { visible: !!details.uniqueSerial },
        unique_item_plaque_widget: {
            children: details.uniqueSerial && (
                <LimitedItemPreviewOverlayView
                    serialNumber={details.uniqueSerial.number}
                    seriesSize={details.uniqueSerial.series}
                    layout={{ left: 0, top: 0 }}
                />
            ),
        },
        rarity_item_overlay_container: { visible: false },
        nft_indicator: { visible: details.isNft },
        nft_icon: { asset: LayoutImage('habbo-room-ui-com/icon_nft.png') },
        owner_spacer: { visible: showsOwner },
        owner_region: {
            visible: showsOwner,
            tooltip: (details.ownerKind === 'user') ? t('infostand.profile.link.tooltip') : '',
            onPointerTap: onOpenOwner,
            onPointerOver: () => setOwnerHovered(true),
            onPointerOut: () => setOwnerHovered(false),
        },
        owner_link: { visible: details.ownerKind === 'user', style: ownerHovered ? '22' : '21' },
        bcw_icon: { visible: details.ownerKind === 'builders_club' },
        temp_icon: { visible: details.ownerKind === 'temporary' },
        owner_name: { caption: ownerName },
        group_details_spacer: { visible: !!details.group },
        group_details_container: { visible: !!details.group, onPointerTap: onOpenGroup },
        group_badge_image: { visible: !!details.group?.badge.length, asset: details.group?.badge.length ? groupBadgeUrl(details.group.badge) : undefined },
        group_name: { visible: !!details.group?.name.length, caption: details.group?.name ?? '' },
        expiration_text: {
            visible: details.expiration >= 0,
            caption: t('infostand.rent.expiration', '', { time: GetFriendlyTime(t, Math.max(0, details.expiration)) }),
        },
        purchase_buttons: { visible: showsPurchaseButtons },
        bc_place_button: { visible: details.canPlaceMore, onPointerTap: onPlaceMore },
        catalog_button: { visible: details.canBuy, onPointerTap: onBuy },
        rent_button: { visible: details.canRent, onPointerTap: onRent },
        extend_button: { visible: details.canExtend, onPointerTap: onExtend },
        buyout_button: { visible: details.canBuyout, onPointerTap: onBuyout },
        furni_details_spacer: { visible: isStaff },
        furni_details_text: { visible: isStaff, caption: `id: ${staffId}` },
        infostand_element_list: { added: brandingItems },
        custom_variables: { visible: !!customVariables.length },
        variable_list: { items: variableItems },
        set_values: { onPointerTap: () => onSetCustomVariables(customVariables) },
        button_list: { visible: buttonsVisible },
        move: { visible: canMove, onPointerTap: onMove },
        rotate: { visible: canRotate, onPointerTap: onRotate },
        pickup: { visible: pickupMode !== PICKUP_NONE, caption: t((pickupMode === PICKUP_FULL) ? 'infostand.button.pickup' : 'infostand.button.eject'), onPointerTap: onPickup },
        save_branding_configuration: { visible: canSaveBranding && hasBranding, onPointerTap: () => onSaveBranding(brandingValues) },
        use: { visible: canUse, onPointerTap: onUse },
        wired_inspect: { visible: canWiredInspect, onPointerTap: onWiredInspect },
        recolor: { visible: canRecolor, onPointerTap: onRecolor },
        label_settings: { visible: canLabelSettings, onPointerTap: onLabelSettings },
        // The layout gives `relink` no caption, so the code does.
        relink: { visible: canRelink, caption: t('teleport.relink', 'Relink'), onPointerTap: onRelink },
        hits_remaining: { visible: !!details.crackable, caption: details.crackable ? t('infostand.crackable_furni.hits_remaining', '', { hits: String(details.crackable.hits), target: String(details.crackable.target) }) : '' },
        now_playing_text: { caption: t(details.jukebox?.playing ? 'infostand.jukebox.text.now.playing' : 'infostand.jukebox.text.not.playing') },
        icon_disc: { asset: LayoutImage('habbo-room-ui-com/jb_icon_disc.png') },
        icon_composer: { asset: LayoutImage('habbo-room-ui-com/jb_icon_composer.png') },
        ...(track && {
            track_name_text: { caption: track.name },
            track_creator_text: { caption: track.creator },
        }),
    };

    for (const spacer of SPACERS) bindings[spacer] = { ...bindings[spacer], color: colors.spacer };

    // A module's button is a copy of `move` its patch put last in the row (`clientModuleMenuRow`).
    for (const { row, label, press } of moduleButtons) bindings[`button_list/${row}`] = { visible: true, caption: label, onPointerTap: press };

    const elements = template?.elements ?? [];
    const layoutBindings = Object.fromEntries(Object.entries(bindings).filter(([ key ]) => key.includes('/') || !!findTemplateChild(elements, key)));

    const arrange = ({ find, root }: TemplateWindows) => {
        const fitText = (key: string) => {
            const text = find(key);

            text?.setHeight(text.textHeight + 5);
        };

        fitText('name_text');
        fitText('description_text');

        if (track) {
            fitText('track_name_text');
            fitText('track_creator_text');
        }

        find('image')?.setHeight(imageHeight);
        find('nft_indicator')?.setHeight(details.isNft ? NFT_INDICATOR_HEIGHT : 0);

        const window = root();
        const border = find('info_border');
        const list = find('infostand_element_list');
        const buttonList = find('button_list');

        if (!window || !border || !list || !buttonList) return;

        buttonList.setWidth(buttonList.scrollableRegion.width);
        list.setHeight(list.scrollableRegion.height);
        border.setHeight(list.height + 20);
        window.setWidth(Math.max(border.width, buttonList.width));
        window.setHeight(window.scrollableRegion.height);

        if (border.width < buttonList.width) {
            border.setX(window.width - border.width);
            buttonList.setX(0);
        } else {
            buttonList.setX(window.width - buttonList.width);
            border.setX(0);
        }

        find('custom_variables')?.setX(border.x);
    };

    return (
        <TemplateWindow
            id={VARIANT_TEMPLATES[details.variant]}
            bindings={layoutBindings}
            arrange={arrange}
            context={{ type: 'furni', objectId: details.objectId, category: details.kind, typeId: details.typeId, className: details.className, name: details.name, description: details.description, ownerId: details.ownerId, ownerName: details.ownerName }}
        />
    );
};
