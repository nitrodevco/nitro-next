/**
 * The room info panel behind the tool column's settings button (`RoomInfoViewCtrl`, layout
 * `iro_room_details_framed`): what the room is, who owns it, how it is rated, and what the viewer
 * may do about it. `arrange` does the layout in the order Flash does.
 *
 * - On your home room `make_home_region` is hidden and the plain `home` bitmap shows, with no region
 *   or tooltip.
 * - The layout's `thumb_up` bitmap is never filled, so the rate button is an invisible click area
 *   with the `navigator.rateroom` tooltip.
 * - `remove_rights_region` shows to whoever holds rights without owning the room; a click gives them
 *   up with no confirm.
 */
import { useState } from 'react';

import { useTranslation } from '#base/context/system';
import { getLayoutChildByName, LayoutImage, LayoutWindow, TemplateBindings, TemplateItem, TemplateWindow, TemplateWindows, useTemplate, useTemplateFrame } from '#base/theme';
import { getLowestPoint, layoutChildrenInArea } from '#base/views/shared/flashWindowUtils';

export interface RoomInfoViewProps {
    roomName: string;
    description: string;
    ownerName: string;
    /** A public room hides its owner and shows its own blurb in place of one. */
    showOwner: boolean;
    tags: string[];
    rating: number;
    /** Zero when the room has no place in the rankings yet. */
    ranking: number;
    thumbnailUrl: string;
    /** Shown only with the `NAVIGATOR_ROOM_THUMBNAIL_CAMERA` perk. */
    showThumbnail: boolean;
    /** With the perk and `canEditRoomSettings`. */
    canAddThumbnail: boolean;
    onAddThumbnail: () => void;
    /** `embed.showInRoomInfo`. */
    showEmbed: boolean;
    /** The room's link. */
    embedSrc: string;
    /** Under 1 for a room with no group. */
    groupId: number;
    groupName: string;
    /** The group badge's image url. */
    groupBadgeUrl: string;
    onGroupInfo: () => void;
    isHome: boolean;
    isFavourite: boolean;
    /** Your own rooms are never favourited, so neither button is offered on them. */
    canFavourite: boolean;
    canRate: boolean;
    /** Owner or room controller: the settings and floor-plan entries only appear for them. */
    canEditRoomSettings: boolean;
    /** `canEditRoomSettings && room.custom.filter.enabled`. */
    canEditRoomFilter: boolean;
    /** Staff only. */
    canStaffPick: boolean;
    isStaffPicked: boolean;
    canMuteAll: boolean;
    allInRoomMuted: boolean;
    /** Anyone with rights in the room may edit its floor plan. */
    canEditFloorPlan: boolean;
    /** The feature is on and the server let the user manage the room. */
    canManageRaidProtection: boolean;
    /** `room.report.enabled`. */
    canReport: boolean;
    /** Only offered where rights were given rather than owned. */
    canRemoveRights: boolean;
    onOpenOwnerProfile: () => void;
    onSelectTag: (tag: string) => void;
    onRate: () => void;
    onToggleFavourite: () => void;
    onMakeHome: () => void;
    onRemoveRights: () => void;
    onRoomSettings: () => void;
    onRaidProtection: () => void;
    onRoomFilter: () => void;
    onReport: () => void;
    onFloorPlanEditor: () => void;
    onToggleStaffPick: () => void;
    onMuteAll: () => void;
    onClose: () => void;
}

const LIBRARY = 'habbo-navigator-com';

/** The window is the content's lowest point plus this. */
const WINDOW_EXTRA_HEIGHT = 45;

const GUILD_INFO_X = 11;

const COLUMN_SPACING = 3;

const MAX_TAGS = 4;
const TAG_ROW_HEIGHT = 14;

/** The size of each corner button's bitmap, which is sized to its image; the region around it is not. */
const BUTTON_IMAGES: Record<string, { width: number; height: number }> = {
    remove_rights: { width: 17, height: 22 },
    make_home: { width: 19, height: 14 },
    home: { width: 19, height: 14 },
    favourite: { width: 18, height: 16 },
    make_favourite: { width: 18, height: 16 },
};

const ROOM_DETAILS_COLUMN = [ 'room_name', 'owner_name_cont', 'rating_cont', 'ranking_cont', 'padding_cont', 'tags', 'room_desc', 'thumbnail_container' ];
const BUTTONS_COLUMN = [ 'room_settings_button', 'raid_protection_settings_button', 'room_filter_button', 'floor_plan_editor_button', 'staff_pick_button', 'room_report_button', 'room_muteall_button' ];
const CONTENT_COLUMN = [ 'room_details', 'public_space_details', 'guild_info', 'embed_info', 'buttons_cont' ];

/** The named visible children with a height, from `y` down, `spacing` apart. */
const moveChildrenToColumn = (window: LayoutWindow, names: readonly string[], y: number, spacing: number) => {
    for (const name of names) {
        const child = getLayoutChildByName(window, name);

        if (!child || !child.visible || child.height <= 0) continue;

        child.setY(y);
        y += child.height + spacing;
    }
};

/** The named visible children from `x` across, at `y`, `spacing` apart. */
const moveChildrenToRow = (window: LayoutWindow, names: readonly string[], x: number, y: number, spacing: number) => {
    for (const name of names) {
        const child = getLayoutChildByName(window, name);

        if (!child || !child.visible) continue;

        child.setX(x);
        child.setY(y);
        x += child.width + spacing;
    }
};

const prepareButton = (find: TemplateWindows['find'], name: string) => {
    const bitmap = find(name);
    const image = BUTTON_IMAGES[name];

    if (!bitmap || !image) return;

    bitmap.setWidth(image.width);
    bitmap.setHeight(image.height);
};

/** The caption as wide as its text, the value 3 after it. */
const setupLabelAndValue = (find: TemplateWindows['find'], container: string, caption: string, value: string) => {
    const box = find(container);
    const label = find(`${container}/${caption}`);

    if (!box || !label) return;

    label.setWidth(label.textWidth);
    moveChildrenToRow(box, [ caption, value ], label.x, label.y, 3);
};

const tagPiece = (piece: 'l' | 'm' | 'r', hovered: boolean) => LayoutImage(`${LIBRARY}/tag_${piece}${hovered ? '_reactive' : ''}.png`);

export const RoomInfoView = ({
    roomName,
    description,
    ownerName,
    showOwner,
    tags,
    rating,
    ranking,
    thumbnailUrl,
    showThumbnail,
    canAddThumbnail,
    onAddThumbnail,
    showEmbed,
    embedSrc,
    groupId,
    groupName,
    groupBadgeUrl,
    onGroupInfo,
    isHome,
    isFavourite,
    canFavourite,
    canRate,
    canEditRoomSettings,
    canStaffPick,
    isStaffPicked,
    canMuteAll,
    allInRoomMuted,
    canEditFloorPlan,
    canManageRaidProtection,
    canEditRoomFilter,
    canReport,
    canRemoveRights,
    onOpenOwnerProfile,
    onSelectTag,
    onRate,
    onToggleFavourite,
    onMakeHome,
    onRemoveRights,
    onRoomSettings,
    onRaidProtection,
    onRoomFilter,
    onReport,
    onFloorPlanEditor,
    onToggleStaffPick,
    onMuteAll,
    onClose,
}: RoomInfoViewProps) => {
    const t = useTranslation();
    const tagTemplate = useTemplate(`${LIBRARY}/iro_tag_xml`);
    const guildTemplate = useTemplate(`${LIBRARY}/guild_info_xml`);
    const [ ownerHovered, setOwnerHovered ] = useState(false);
    const [ hoveredTag, setHoveredTag ] = useState(-1);
    const [ embedExpanded, setEmbedExpanded ] = useState(false);
    // The region hides on the click itself, for as long as this window lives.
    const [ rightsRemoved, setRightsRemoved ] = useState(false);
    const frame = useTemplateFrame({ id: 'room-info', centered: true, rememberPosition: false, resizeDirection: 'none', onClose });

    // A tag for each of the first four that has text.
    const shownTags = tags.slice(0, MAX_TAGS).map((tag, index) => ({ tag, index })).filter(({ tag }) => !!tag.length);

    const tagItems: TemplateItem[] = tagTemplate
        ? shownTags.map(({ tag, index }) => ({
                key: `tag.${index}`,
                from: tagTemplate,
                bindings: {
                    '': {
                        onPointerTap: () => onSelectTag(tag),
                        onPointerOver: () => setHoveredTag(index),
                        onPointerOut: () => setHoveredTag(current => (current === index ? -1 : current)),
                    },
                    txt: { caption: `#${tag}` },
                    bg_l: { asset: tagPiece('l', hoveredTag === index) },
                    bg_m: { asset: tagPiece('m', hoveredTag === index) },
                    bg_r: { asset: tagPiece('r', hoveredTag === index) },
                },
                arrange: ({ find, root }) => {
                    const text = find('txt');

                    if (!text) return;

                    text.setWidth(text.textWidth + 5);
                    root()?.setWidth(text.width + 3);
                },
            }))
        : [];

    const guildItems: TemplateItem[] = guildTemplate
        ? [ {
                key: 'guild_info',
                from: guildTemplate,
                bindings: {
                    '': { visible: groupId >= 1, onPointerTap: onGroupInfo },
                    guild_base_txt: { caption: t('navigator.guildbase', '', { groupName }) },
                    guild_badge: { asset: groupBadgeUrl },
                },
            } ]
        : [];

    const bindings: TemplateBindings = {
        event_window: { added: guildItems },
        embed_info: { visible: showEmbed },
        icon_weblink: { asset: LayoutImage(`${LIBRARY}/icon_weblink.png`) },
        embed_info_txt: { visible: embedExpanded },
        embed_src_txt: { visible: embedExpanded, caption: embedSrc },
        embed_info_region: { onPointerTap: () => setEmbedExpanded(!embedExpanded) },
        public_space_details: { visible: false },

        room_name: { caption: roomName },
        owner_name_cont: {
            visible: showOwner,
            onPointerTap: onOpenOwnerProfile,
            onPointerOver: () => setOwnerHovered(true),
            onPointerOut: () => setOwnerHovered(false),
        },
        icon_eye_off: { visible: !ownerHovered },
        icon_eye_over: { visible: ownerHovered },
        owner_name: { caption: ownerName },
        room_desc: { visible: !!description.length, caption: description },
        tags: { visible: !!shownTags.length, added: tagItems },
        rating_region: { visible: canRate, onPointerTap: onRate },
        rating_txt: { caption: String(rating) },
        ranking_cont: { visible: ranking > 0 },
        ranking_txt: { caption: String(ranking) },
        thumbnail_container: { visible: showThumbnail },
        thumbnail_image: thumbnailUrl.length ? { asset: thumbnailUrl } : {},
        add_thumbnail_region: { visible: canAddThumbnail, onPointerTap: onAddThumbnail },

        remove_rights_region: {
            visible: canRemoveRights && !rightsRemoved,
            onPointerTap: () => {
                onRemoveRights();
                setRightsRemoved(true);
            },
        },
        remove_rights: { asset: LayoutImage(`${LIBRARY}/remove_rights.png`) },
        make_home_region: { visible: !isHome, onPointerTap: onMakeHome },
        make_home: { asset: LayoutImage(`${LIBRARY}/make_home.png`) },
        home: { visible: isHome, asset: LayoutImage(`${LIBRARY}/home.png`) },
        favourite_region: { visible: canFavourite && isFavourite, onPointerTap: onToggleFavourite },
        favourite: { asset: LayoutImage(`${LIBRARY}/favourite.png`) },
        make_favourite_region: { visible: canFavourite && !isFavourite, onPointerTap: onToggleFavourite },
        make_favourite: { asset: LayoutImage(`${LIBRARY}/make_favourite.png`) },

        buttons_cont: { visible: canEditRoomSettings || canManageRaidProtection || canEditRoomFilter || canEditFloorPlan || canStaffPick || canReport || canMuteAll },
        room_settings_button: { visible: canEditRoomSettings, onPointerTap: onRoomSettings },
        raid_protection_settings_button: { visible: canManageRaidProtection, onPointerTap: onRaidProtection },
        room_filter_button: { visible: canEditRoomFilter, onPointerTap: onRoomFilter },
        floor_plan_editor_button: { visible: canEditFloorPlan, onPointerTap: onFloorPlanEditor },
        staff_pick_button: {
            visible: canStaffPick,
            caption: t(isStaffPicked ? 'navigator.staffpicks.unpick' : 'navigator.staffpicks.pick'),
            onPointerTap: onToggleStaffPick,
        },
        room_report_button: { visible: canReport, onPointerTap: onReport },
        room_muteall_button: {
            visible: canMuteAll,
            caption: allInRoomMuted ? '${navigator.muteall_on}' : '${navigator.muteall_off}',
            onPointerTap: onMuteAll,
        },
    };

    const arrange = ({ find }: TemplateWindows) => {
        const window = find('event_window');
        const content = window?.children.find(child => child.frameContent);
        const details = find('room_details');

        if (!window || !content || !details) return;

        for (const name of Object.keys(BUTTON_IMAGES)) prepareButton(find, name);

        const owner = find('owner_name_cont');

        if (owner) layoutChildrenInArea(owner, 1000, 10, 2, 5);

        setupLabelAndValue(find, 'rating_cont', 'rating_caption', 'rating_txt');
        setupLabelAndValue(find, 'ranking_cont', 'ranking_caption', 'ranking_txt');

        const name = find('room_name');

        if (name) name.setHeight(name.textHeight + 5);

        const tagsWindow = find('tags');

        if (tagsWindow) {
            layoutChildrenInArea(tagsWindow, details.width - tagsWindow.x, TAG_ROW_HEIGHT);
            tagsWindow.setHeight(getLowestPoint(tagsWindow));
        }

        const desc = find('room_desc');

        if (desc && desc.visible) desc.setHeight(desc.textHeight + 5);

        const ratingText = find('rating_txt');

        if (ratingText) find('rating_region')?.setX(ratingText.x + ratingText.width + 5);

        moveChildrenToColumn(details, ROOM_DETAILS_COLUMN, name?.y ?? 0, 0);
        details.setHeight(getLowestPoint(details));

        const embed = find('embed_info');
        const embedText = find('embed_info_txt');
        const embedSrcField = find('embed_src_txt');
        const embedRegion = find('embed_info_region');

        if (embed && embed.visible && embedText && embedSrcField && embedRegion) {
            embedText.setHeight(embedText.textHeight + 5);
            embedSrcField.setY(embedText.y + embedText.height + 2);
            embedRegion.visible = false;
            embed.setHeight(getLowestPoint(embed) + 5);
            embedRegion.visible = true;
            embedRegion.setHeight(embedExpanded ? embedSrcField.y : embed.height);
        }

        const buttons = find('buttons_cont');

        if (buttons) {
            moveChildrenToColumn(buttons, BUTTONS_COLUMN, 0, COLUMN_SPACING);
            buttons.setHeight(getLowestPoint(buttons));
        }

        moveChildrenToColumn(content, CONTENT_COLUMN, 0, COLUMN_SPACING);
        find('guild_info')?.setX(GUILD_INFO_X);
        window.setHeight(getLowestPoint(content) + WINDOW_EXTRA_HEIGHT);
    };

    return (
        <TemplateWindow
            id={`${LIBRARY}/iro_room_details_framed_xml`}
            frame={frame}
            bindings={bindings}
            arrange={arrange}
        />
    );
};
