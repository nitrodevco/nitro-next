import { AvatarGenderType, ISimpleRoomObjectData } from '@nitrodevco/nitro-api';
import { FederatedPointerEvent } from 'pixi.js';
import { useEffect, useRef, useState } from 'react';

import { changeMotto, openClientLink, openProfile, RELATIONSHIP_BOBBA, RELATIONSHIP_HEART, RELATIONSHIP_SMILE, requestUserDetails, showGroupBadgeInfo } from '#base/commands';
import { useWebSocketContext } from '#base/context/communication';
import { useRoomStore } from '#base/context/room';
import { useConfigBoolean, useConfigValue, useSystemStore, useTranslation } from '#base/context/system';
import { useRoomUserData } from '#base/hooks';
import { LayoutImage, LayoutWindow, TemplateBindings, TemplateWindow, TemplateWindows, ThemeImage, useAvatarImageTexture } from '#base/theme';
import { isHandItem, wornCollectibleCards, wornCollectibleItems, WornCollectibleTrigger } from '#base/utils';
import { useBadgeGlowColors } from '#base/views/shared/useBadgeGlow';

import { InfostandBadgeView } from './InfostandBadgeView';
import { InfostandWornCollectibleCardsView } from './InfostandWornCollectibleCardsView';
import { useInfostandWornCollectibleCards } from './useInfostandWornCollectibleCards';

/**
 * The infostand for a user - `InfoStandUserView`, drawn from its Flash template
 * (`habbo-room-ui-com/user_view`): their name (a link to their profile), their look and badges with
 * the group badge, the collectibles they wear, their motto (editable when it is your own), their
 * badge rank, achievement score and what they carry, and who they have a relationship with.
 * Selecting them asks for the badges and relationships, which fill in a moment later.
 *
 * What the code sets on the layout's elements are the bindings: `setMotto`'s text, colour and pen,
 * the crocodile sticker over the avatar, the `badgesRank`, `achievementScore` and `carryItem` rows and
 * their spacers, `setRelationshipStatuses`' rows, and `createWindow`'s config gates. What it measures
 * and moves is `arrange`: the motto field `textHeight + 5` high within 23-50 and its container 3
 * higher, the hand item text `textHeight + 5`, and `updateWindow` - the border the element list's
 * height plus 20, the window the border's size. The element list follows its items itself
 * (`resize_on_item_update`).
 *
 * The collectibles worn are two badges (`UnknownClass_16f02a`, made over `info_border`, and
 * `updateBadges2`): `nft_trigger` for the NFT avatar, `ltd_trigger` for the numbered clothing, each
 * shown when there is one. Build 135 puts them in `collectible_footer`, a strip under the avatar that
 * shows with either: the portrait and the avatar's profile link end where it starts, both badges stand
 * side by side, and one alone is centred in it. Over a badge, or pinned by a click on it, its cards
 * open left of the infostand (`useInfostandWornCollectibleCards`, `InfostandWornCollectibleCardsView`).
 *
 * The badge widgets hold `InfostandBadgeView`, which draws the badge and names it on hover with its
 * owner count (`showBadgeInfo`'s details); a `badge_image` binding draws the badge only. `home_icon`
 * holds `icon_home` drawn at 0,0 unstretched - `createWindow` copies it into a bitmap of the window's
 * own 16x15, which a binding's `asset` would stretch to the window. `avatar_image` holds the cropped
 * render: `AvatarImageWidget.refresh` sizes the widget to it, and the widget is centred in its region
 * (`params` centre both ways), so a resize re-centres it as `WE_RESIZED` does.
 *
 * Not drawn, as in this revision: `setRealName` looks for a `realname_text` the layout does not have,
 * and `xp` an `xp_text`.
 */
export interface InfostandUserViewProps {
    objectData: ISimpleRoomObjectData;
    onClose: () => void;
}

/** `RelationshipStatusEnum.displayableStatuses`, in the order the infostand lists them. */
const RELATIONSHIP_ROWS: { type: number; name: string }[] = [
    { type: RELATIONSHIP_HEART, name: 'heart' },
    { type: RELATIONSHIP_SMILE, name: 'smile' },
    { type: RELATIONSHIP_BOBBA, name: 'bobba' },
];

/** The motto that swaps the avatar for a crocodile - `InfoStandUserView.setMotto`. */
const CROCODILE_MOTTO = 'crikey';

/** `InfoStandUserView.LINK_COLOR_ACTIONS_DEFAULT` / `_HOVER`: the name link's colour, out and over. */
const NAME_COLOR = 0xffffff;
const NAME_HOVER_COLOR = 0x91c2ff;

/** `MOTTO_UNCHANGED_COLOR` / `MOTTO_EDITED_COLOR`: a motto as it stands, and one being edited or the change prompt. */
const MOTTO_COLOR = 0xffffff;
const MOTTO_EDITED_COLOR = 0xaaaaaa;

/** `MIN_MOTTO_HEIGHT` / `MAX_MOTTO_HEIGHT`: the motto field's height is `textHeight + 5` between these. */
const MIN_MOTTO_HEIGHT = 23;
const MAX_MOTTO_HEIGHT = 50;

/** `onMottoKeyboard`: Enter sends a motto at most once in this many milliseconds. */
const MOTTO_SEND_INTERVAL = 2000;

/** `createWindow`: the badge widgets `badge_0` to `badge_4`. */
const BADGE_SLOTS = [ 0, 1, 2, 3, 4 ];

/** `getLink(0, -1, getBadgeLeaderboardPageForCurrentUser())`: the badge leaderboard's first page. */
const BADGE_LEADERBOARD_LINK = 'badge_leaderboard/0/-1/0';

/** The cropped render's direction - `avatar_image:direction` `southwest`. */
const AVATAR_DIRECTION = 4;

const TEMPLATE = 'habbo-room-ui-com/user_view';

/** `WindowController.center`: the window in the middle of its parent, rounded. */
const centerInParent = (window: LayoutWindow) => {
    if (!window.parent) return;

    window.setX(Math.round((window.parent.width / 2) - (window.width / 2)));
    window.setY(Math.round((window.parent.height / 2) - (window.height / 2)));
};

export const InfostandUserView = ({ objectData, onClose }: InfostandUserViewProps) => {
    const info = useRoomUserData(objectData.objectId);
    // `InfoStandUserView.badgesRank`: shown whenever the server sends a rank (>= 0) - Flash has no config gate for it.
    const badgesRank = useRoomStore(x => x.usersByRoomObjectId[objectData.objectId]?.badgesRank ?? -1);
    // `UserData.collectibles`, which `updateBadges2` reads off the room's user data.
    const collectibles = useRoomStore(x => x.usersByRoomObjectId[objectData.objectId]?.collectibles);
    const floorItems = useSystemStore(x => x.floorItems);
    const { borderRef, openCards, overBadge, tapBadge, leaveCards, keepCards, closeCards } = useInfostandWornCollectibleCards(objectData.objectId, collectibles);
    const [ editingObjectId, setEditingObjectId ] = useState<number | undefined>(undefined);
    const [ motto, setMotto ] = useState('');
    const [ nameHovered, setNameHovered ] = useState(false);
    const lastMottoSent = useRef(0);
    const mottoMaxLength = useConfigValue<number>('motto.max.length') ?? 38;
    const mottoChangeEnabled = useConfigBoolean('infostand.motto.change.enabled');
    // `InfoStandWidgetHandler.isActivityDisplayEnabled` shows `score_spacer`, `score_text` and `score_value`.
    const activityDisplayEnabled = useConfigBoolean('activity.point.display.enabled');
    // `InfoStandUserView.createWindow`: `relationship_status_container.visible = getBoolean("relationship.status.enabled")`.
    const relationshipsEnabled = useConfigBoolean('relationship.status.enabled');
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const avatar = useAvatarImageTexture(info?.figure || undefined, info?.gender ?? AvatarGenderType.Male, { cropped: true, direction: AVATAR_DIRECTION });
    // Not Flash's: who is shown, for extensions that skin the infostand by it (`docs/template-patches.md`).
    const templateContext = info ? { type: 'user', userId: info.webId, name: info.name, figure: info.figure, gender: info.gender, isOwnUser: info.isOwnUser } : undefined;

    const webId = info?.webId ?? -1;
    const glowColorOf = useBadgeGlowColors();
    // `onUserInfo` / `refreshBadges` (`shouldPlayGlowForUserInfo`): the badges glow as a user's infostand
    // shows, and again when the badges it shows change - not when they only go missing for a moment.
    const badgeSignature = (info?.badges ?? []).map(badge => `${badge.badgeIndex}:${badge.badgeCode}:${badge.badgeRarityId}`).join(',');
    const [ badgeGlow, setBadgeGlow ] = useState({ webId, signature: badgeSignature, signal: 0 });

    if ((badgeGlow.webId !== webId) || ((badgeGlow.signature !== badgeSignature) && badgeSignature.length)) {
        setBadgeGlow({ webId, signature: badgeSignature, signal: badgeGlow.signal + 1 });
    }

    // `handleGetUserInfoMessage`: every selection asks again, so the badges are current.
    useEffect(() => {
        if (webId < 0) return;

        requestUserDetails(send, webId);
    }, [ webId, send ]);

    if (!info) return null;

    // Which object's motto is being edited: selecting someone else simply stops matching.
    const isEditingMotto = editingObjectId === objectData.objectId;
    const canEditMotto = info.isOwnUser && mottoChangeEnabled;
    const mottoPrompt = t('infostand.motto.change');

    const submitMotto = () => {
        if (motto.length > mottoMaxLength) return;

        changeMotto(send, motto);
        setEditingObjectId(undefined);
    };

    // `onMottoKeyboard`: Enter sends the motto unless one went less than 2 seconds ago, or it is the prompt.
    const enterMotto = () => {
        const now = Date.now();

        if (((now - lastMottoSent.current) <= MOTTO_SEND_INTERVAL) || (motto === mottoPrompt)) return;

        lastMottoSent.current = now;
        submitMotto();
    };

    // `onMottoClicked`: the prompt is cleared for typing.
    const startEditingMotto = () => {
        if (!canEditMotto || isEditingMotto) return;

        setMotto(info.motto);
        setEditingObjectId(objectData.objectId);
    };

    const badgeInSlot = (slot: number) => info.badges.find(badge => badge.badgeIndex === (slot + 1));
    const showsCrocodile = info.motto.toLowerCase().includes(CROCODILE_MOTTO);
    const carriesItem = isHandItem(info.carryItem);
    // `setMotto`: your own empty motto reads as the change prompt, in the edited colour.
    const showsMottoPrompt = info.isOwnUser && !info.motto.length;
    const showsBadgesRank = badgesRank >= 0;
    // `updateBadges2`: the NFT avatar's token and the clothing worn; `UserData.collectibles` is null for a blocked user.
    const shownCollectibles = info.isBlocked ? null : collectibles;
    const nftToken = shownCollectibles?.nftAvatarId ?? '';
    const wornItems = wornCollectibleItems(shownCollectibles, floorItems);
    const showsNftBadge = nftToken.length > 0;
    const showsLtdBadge = wornItems.length > 0;
    const showsCollectibleFooter = showsNftBadge || showsLtdBadge;
    const cards = openCards ? wornCollectibleCards(openCards.trigger, nftToken, wornItems, t('infostand.text.nft_avatar', 'NFT Avatar')) : [];

    // `UnknownClass_16f02a`'s constructor: over, out and click on each badge.
    const wornBadge = (trigger: WornCollectibleTrigger, visible: boolean) => ({
        visible,
        onPointerOver: (event: FederatedPointerEvent) => overBadge(trigger, event),
        onPointerOut: leaveCards,
        onPointerTap: (event: FederatedPointerEvent) => tapBadge(trigger, event),
    });

    const bindings: TemplateBindings = {
        '#close': { onPointerTap: onClose },
        // `onButtonClicked`: `RWUAM_OPEN_HOME_PAGE`, the user's profile.
        home_icon: {
            onPointerTap: () => openProfile(send, info.webId),
            children: (
                <ThemeImage
                    src={LayoutImage('habbo-room-ui-com/icon_home.png')}
                    bitmap={{ stretchedX: false, stretchedY: false }}
                    eventMode="none"
                    layout={{ position: 'absolute', left: 0, top: 0, width: 16, height: 15 }}
                />
            ),
        },
        sticker_croco: { visible: showsCrocodile },
        // `onProfileLink`: a click opens the profile; over and out colour the name.
        profile_link: {
            onPointerTap: () => openProfile(send, info.webId),
            onPointerOver: () => setNameHovered(true),
            onPointerOut: () => setNameHovered(false),
        },
        name_text: { caption: info.name, color: nameHovered ? NAME_HOVER_COLOR : NAME_COLOR },
        avatar_image_profile_link: { onPointerTap: () => openProfile(send, info.webId) },
        avatar_image: {
            visible: !showsCrocodile,
            children: avatar.texture && (
                <pixiSprite
                    texture={avatar.texture}
                    eventMode="none"
                    layout={{ position: 'absolute', left: 0, top: 0, width: avatar.width, height: avatar.height }}
                />
            ),
        },
        badge_group: {
            children: (
                <InfostandBadgeView
                    code={info.groupBadge}
                    group
                    groupName={info.groupName}
                    // `selectGroupBadge`: `HabboGroupsManager.showGroupBadgeInfo`, the group's own window.
                    onPress={info.groupId ? () => showGroupBadgeInfo(send, info.groupId) : undefined}
                    layout={{ position: 'absolute', left: 0, top: 0 }}
                />
            ),
        },
        // `setMotto`: the pen and an enabled field for your own motto only.
        'changemotto.image': { visible: info.isOwnUser, onPointerTap: startEditingMotto },
        motto_text: {
            caption: isEditingMotto ? motto : (showsMottoPrompt ? mottoPrompt : info.motto),
            color: (isEditingMotto || showsMottoPrompt) ? MOTTO_EDITED_COLOR : MOTTO_COLOR,
            disabled: !canEditMotto,
            focused: isEditingMotto,
            onFocus: startEditingMotto,
            onChange: setMotto,
            // `word_wrap` without `multiline`: the field wraps, and Enter is a key, not a line break.
            onEnter: enterMotto,
            onBlur: () => {
                if (isEditingMotto) submitMotto();
            },
        },
        badges_rank_spacer: { visible: showsBadgesRank },
        // `onBadgesRankClicked`: the badge leaderboard.
        badges_rank_region: { visible: showsBadgesRank, onPointerTap: () => openClientLink(send, BADGE_LEADERBOARD_LINK) },
        badges_rank_text: { caption: t('infostand.text.badges_rank', '', { rank: `#${badgesRank}` }) },
        // `UnknownClass_16f02a.update`: each badge shown when it has something, with its icon (`setAsset`),
        // and their footer with either; a box filling the border for `open`'s `_border.getGlobalRectangle`.
        collectible_footer: { visible: showsCollectibleFooter },
        nft_trigger: wornBadge('nft', showsNftBadge),
        nft_icon: { asset: LayoutImage('habbo-room-ui-com/icon_nft_small.png') },
        ltd_trigger: wornBadge('ltd', showsLtdBadge),
        ltd_icon: { asset: LayoutImage('habbo-room-ui-com/icon_ltd.png') },
        info_border: {
            children: (
                <pixiContainer
                    ref={borderRef}
                    eventMode="none"
                    layout={{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }}
                />
            ),
        },
        score_spacer: { visible: activityDisplayEnabled },
        score_text: { visible: activityDisplayEnabled },
        score_value: { visible: activityDisplayEnabled, caption: String(info.achievementScore) },
        handitem_spacer: { visible: carriesItem },
        handitem_txt: {
            visible: carriesItem,
            caption: carriesItem ? t('infostand.text.handitem', '', { item: t(`handitem${info.carryItem}`, `handitem${info.carryItem}`) }) : undefined,
        },
        relationship_status_container: { visible: relationshipsEnabled },
    };

    // `setBadge`: the slot's badge, cleared (`clearBadges`) when there is none.
    for (const slot of BADGE_SLOTS) {
        const selected = badgeInSlot(slot);

        bindings[`badge_${slot}`] = {
            children: (
                <InfostandBadgeView
                    code={selected?.badgeCode}
                    ownerCount={selected?.ownerCount}
                    rarityId={selected?.badgeRarityId}
                    glowColor={glowColorOf(selected?.badgeRarityId)}
                    glowSignal={badgeGlow.signal}
                    layout={{ position: 'absolute', left: 0, top: 0 }}
                />
            ),
        };
    }

    // `setRelationshipStatuses`: a row for each status with friends, its random friend a link to their
    // profile, and how many others there are.
    for (const { type, name } of RELATIONSHIP_ROWS) {
        const relationship = info.relationships.find(entry => entry.relationshipStatusType === type);
        const shown = !!relationship && (relationship.friendCount > 0);

        bindings[`relationship_${name}`] = { visible: shown };

        if (!relationship) continue;

        bindings[`${name}_randomusername`] = { caption: relationship.randomFriendName, onPointerTap: () => openProfile(send, relationship.randomFriendId) };
        bindings[`${name}_others`] = {
            visible: relationship.friendCount > 1,
            caption: t(`infostand.relstatus.${name}.others`, '', { amount: String(relationship.friendCount - 1) }),
        };
    }

    const arrange = ({ find, root }: TemplateWindows) => {
        // `AvatarImageWidget.refresh`: the widget takes its bitmap's size, and its centring params re-centre it.
        const avatarImage = find('avatar_image');

        if (avatarImage && avatar.texture) avatarImage.setRectangle(avatarImage.x, avatarImage.y, avatar.width, avatar.height);

        // `setMotto` / `onMottoKeyboard`: the field `textHeight + 5` high within 23-50, its container 3 higher.
        const mottoText = find('motto_text');
        const mottoContainer = find('motto_container');

        if (mottoText && mottoContainer) {
            mottoText.setHeight(Math.max(Math.min(mottoText.textHeight + 5, MAX_MOTTO_HEIGHT), MIN_MOTTO_HEIGHT));
            mottoContainer.setHeight(mottoText.height + 3);
        }

        // `carryItem`: the text `textHeight + 5` high.
        const handItem = find('handitem_txt');

        if (handItem) handItem.setHeight(handItem.textHeight + 5);

        // `UnknownClass_16f02a.update` (build 135): with the footer, the portrait ends where it starts and
        // the profile link above it, else the portrait at its bottom and the link its layout's height;
        // the two badges side by side from the NFT badge's layout `x`, or the one shown centred.
        const footer = find('collectible_footer');
        const nftTrigger = find('nft_trigger');
        const ltdTrigger = find('ltd_trigger');

        if (footer) {
            const profileLink = find('avatar_image_profile_link');

            find('portrait_background')?.setHeight(showsCollectibleFooter ? footer.y : (footer.y + footer.height));

            if (profileLink && showsCollectibleFooter) profileLink.setHeight(footer.y - profileLink.y);
        }

        if (nftTrigger && ltdTrigger) {
            if (showsNftBadge && showsLtdBadge) ltdTrigger.setX(nftTrigger.x + nftTrigger.width);
            else if (showsCollectibleFooter) centerInParent(showsNftBadge ? nftTrigger : ltdTrigger);
        }

        // `updateWindow`: the border the element list's height plus 20, the window the border's size.
        const list = find('infostand_element_list');
        const border = find('info_border');
        const view = root();

        if (!list || !border || !view) return;

        border.setHeight(list.height + 20);
        view.setWidth(border.width);
        view.setHeight(border.height);
    };

    return (
        <>
            <TemplateWindow
                id={TEMPLATE}
                bindings={bindings}
                arrange={arrange}
                context={templateContext}
            />
            {(openCards && (cards.length > 0)) && (
                <InfostandWornCollectibleCardsView
                    cards={cards}
                    anchor={openCards.anchor}
                    border={openCards.border}
                    onPointerOver={keepCards}
                    onPointerOut={leaveCards}
                    onClose={closeCards}
                />
            )}
        </>
    );
};
