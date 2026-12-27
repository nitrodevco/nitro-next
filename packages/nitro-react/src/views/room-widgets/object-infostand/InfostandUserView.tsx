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
 * The infostand for a user (`InfoStandUserView`, layout `user_view`). Selecting them asks for the
 * badges and relationships, which fill in a moment later.
 *
 * The worn collectibles are two badges, for the NFT avatar and the numbered clothing, in a footer
 * under the avatar. Over one, or pinned by a click, its cards open left of the infostand.
 *
 * - `home_icon` draws `icon_home` unstretched at its own size, since a binding's `asset` would
 *   stretch it to the window.
 * - A `badge_image` binding draws the badge only, so the badge widgets hold `InfostandBadgeView`,
 *   which also names it on hover.
 *
 * As in Flash, the real name and XP are not drawn: the layout does not have their texts.
 */
export interface InfostandUserViewProps {
    objectData: ISimpleRoomObjectData;
    onClose: () => void;
}

/** The statuses in the order the infostand lists them. */
const RELATIONSHIP_ROWS: { type: number; name: string }[] = [
    { type: RELATIONSHIP_HEART, name: 'heart' },
    { type: RELATIONSHIP_SMILE, name: 'smile' },
    { type: RELATIONSHIP_BOBBA, name: 'bobba' },
];

/** The motto that swaps the avatar for a crocodile. */
const CROCODILE_MOTTO = 'crikey';

/** The name link's colour, out and over. */
const NAME_COLOR = 0xffffff;
const NAME_HOVER_COLOR = 0x91c2ff;

/** A motto as it stands, and one being edited or the change prompt. */
const MOTTO_COLOR = 0xffffff;
const MOTTO_EDITED_COLOR = 0xaaaaaa;

/** The motto field is `textHeight + 5` high, between these. */
const MIN_MOTTO_HEIGHT = 23;
const MAX_MOTTO_HEIGHT = 50;

/** Enter sends a motto at most once in this many milliseconds. */
const MOTTO_SEND_INTERVAL = 2000;

const BADGE_SLOTS = [ 0, 1, 2, 3, 4 ];

/** The badge leaderboard's first page. */
const BADGE_LEADERBOARD_LINK = 'badge_leaderboard/0/-1/0';

/** Southwest. */
const AVATAR_DIRECTION = 4;

const TEMPLATE = 'habbo-room-ui-com/user_view';

/** Centres the window in its parent, rounded. */
const centerInParent = (window: LayoutWindow) => {
    if (!window.parent) return;

    window.setX(Math.round((window.parent.width / 2) - (window.width / 2)));
    window.setY(Math.round((window.parent.height / 2) - (window.height / 2)));
};

export const InfostandUserView = ({ objectData, onClose }: InfostandUserViewProps) => {
    const info = useRoomUserData(objectData.objectId);
    // Shown whenever the server sends a rank (0 or more); Flash has no config gate for it.
    const badgesRank = useRoomStore(x => x.usersByRoomObjectId[objectData.objectId]?.badgesRank ?? -1);
    const collectibles = useRoomStore(x => x.usersByRoomObjectId[objectData.objectId]?.collectibles);
    const floorItems = useSystemStore(x => x.floorItems);
    const { borderRef, openCards, overBadge, tapBadge, leaveCards, keepCards, closeCards } = useInfostandWornCollectibleCards(objectData.objectId, collectibles);
    const [ editingObjectId, setEditingObjectId ] = useState<number | undefined>(undefined);
    const [ motto, setMotto ] = useState('');
    const [ nameHovered, setNameHovered ] = useState(false);
    const lastMottoSent = useRef(0);
    const mottoMaxLength = useConfigValue<number>('motto.max.length') ?? 38;
    const mottoChangeEnabled = useConfigBoolean('infostand.motto.change.enabled');
    const activityDisplayEnabled = useConfigBoolean('activity.point.display.enabled');
    const relationshipsEnabled = useConfigBoolean('relationship.status.enabled');
    const t = useTranslation();
    const { send } = useWebSocketContext();
    const avatar = useAvatarImageTexture(info?.figure || undefined, info?.gender ?? AvatarGenderType.Male, { cropped: true, direction: AVATAR_DIRECTION });
    // Not Flash's: who is shown, for extensions that skin the infostand by it (`docs/template-patches.md`).
    const templateContext = info ? { type: 'user', userId: info.webId, name: info.name, figure: info.figure, gender: info.gender, isOwnUser: info.isOwnUser } : undefined;

    const webId = info?.webId ?? -1;
    const glowColorOf = useBadgeGlowColors();
    // The badges glow as a user's infostand shows, and again when they change, but not when they
    // only go missing for a moment.
    const badgeSignature = (info?.badges ?? []).map(badge => `${badge.badgeIndex}:${badge.badgeCode}:${badge.badgeRarityId}`).join(',');
    const [ badgeGlow, setBadgeGlow ] = useState({ webId, signature: badgeSignature, signal: 0 });

    if ((badgeGlow.webId !== webId) || ((badgeGlow.signature !== badgeSignature) && badgeSignature.length)) {
        setBadgeGlow({ webId, signature: badgeSignature, signal: badgeGlow.signal + 1 });
    }

    // Every selection asks again, so the badges are current.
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

    // Not sent within 2 seconds of the last one, or while it is the change prompt.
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
    // A blocked user shows no collectibles.
    const shownCollectibles = info.isBlocked ? null : collectibles;
    const nftToken = shownCollectibles?.nftAvatarId ?? '';
    const wornItems = wornCollectibleItems(shownCollectibles, floorItems);
    const showsNftBadge = nftToken.length > 0;
    const showsLtdBadge = wornItems.length > 0;
    const showsCollectibleFooter = showsNftBadge || showsLtdBadge;
    const cards = openCards ? wornCollectibleCards(openCards.trigger, nftToken, wornItems, t('infostand.text.nft_avatar', 'NFT Avatar')) : [];

    const wornBadge = (trigger: WornCollectibleTrigger, visible: boolean) => ({
        visible,
        onPointerOver: (event: FederatedPointerEvent) => overBadge(trigger, event),
        onPointerOut: leaveCards,
        onPointerTap: (event: FederatedPointerEvent) => tapBadge(trigger, event),
    });

    const bindings: TemplateBindings = {
        '#close': { onPointerTap: onClose },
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
                    // Opens the group's own window.
                    onPress={info.groupId ? () => showGroupBadgeInfo(send, info.groupId) : undefined}
                    layout={{ position: 'absolute', left: 0, top: 0 }}
                />
            ),
        },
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
        badges_rank_region: { visible: showsBadgesRank, onPointerTap: () => openClientLink(send, BADGE_LEADERBOARD_LINK) },
        badges_rank_text: { caption: t('infostand.text.badges_rank', '', { rank: `#${badgesRank}` }) },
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
        // Sizes the widget to its bitmap, which re-centres it.
        const avatarImage = find('avatar_image');

        if (avatarImage && avatar.texture) avatarImage.setRectangle(avatarImage.x, avatarImage.y, avatar.width, avatar.height);

        const mottoText = find('motto_text');
        const mottoContainer = find('motto_container');

        if (mottoText && mottoContainer) {
            mottoText.setHeight(Math.max(Math.min(mottoText.textHeight + 5, MAX_MOTTO_HEIGHT), MIN_MOTTO_HEIGHT));
            mottoContainer.setHeight(mottoText.height + 3);
        }

        const handItem = find('handitem_txt');

        if (handItem) handItem.setHeight(handItem.textHeight + 5);

        // The portrait and profile link end above the footer when it shows; one badge alone is
        // centred in it.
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
