/**
 * The Builders Club half of `HabboCatalog`: the membership's seconds left, the member and grace
 * flags with the window header's status, and whether a Builders Club offer can be placed in the
 * room, and if not, why.
 *
 * The grace and expiry notifications are shown here directly.
 */
import { CatalogTypeEnum, IPurchasableOffer, RoomControllerLevelEnum, RoomObjectUserType } from '@nitrodevco/nitro-api';
import { StoreApi } from 'zustand';

import { CatalogStore, CatalogWidgetEventEnum, getCatalogStore, getCreatedCatalogStores } from '#base/context/catalog';
import { getRoom, roomStore } from '#base/context/room';
import { configBoolean } from '#base/context/system';

import { showNotification } from '../notifications/notificationCommands';

type CatalogStoreApi = StoreApi<CatalogStore>;

/** Why an offer cannot be placed, 0 when it can. */
export const BUILDER_FURNI_PLACEABLE_STATUS_OKAY = 0;
export const BUILDER_FURNI_PLACEABLE_STATUS_MISSING_OFFER = 1;
export const BUILDER_FURNI_PLACEABLE_STATUS_FURNI_LIMIT_REACHED = 2;
export const BUILDER_FURNI_PLACEABLE_STATUS_NOT_IN_ROOM = 3;
export const BUILDER_FURNI_PLACEABLE_STATUS_NOT_ROOM_OWNER_OR_GROUP_ADMIN = 4;
export const BUILDER_FURNI_PLACEABLE_STATUS_GUILD_ROOM = 5;
export const BUILDER_FURNI_PLACEABLE_STATUS_VISITORS_IN_ROOM = 6;

/**
 * The header is refreshed at most this often, in milliseconds, and only within 200 s either side of
 * an expiry.
 */
const BUILDER_STATUS_REFRESH_INTERVAL = 500;
const BUILDER_STATUS_REFRESH_WINDOW = 200;
const BUILDER_STATUS_REFRESH_PAST = -3;

/** Counted down from the status packet. */
export const getBuilderSecondsLeft = (store: CatalogStoreApi, now: number): number => {
    const { builderSecondsLeftAtUpdate, builderMembershipUpdateTime } = store.getState();

    return builderSecondsLeftAtUpdate - ((now - builderMembershipUpdateTime) / 1000);
};

export const getBuilderSecondsLeftWithGrace = (store: CatalogStoreApi, now: number): number => {
    const { builderSecondsLeftWithGraceAtUpdate, builderMembershipUpdateTime } = store.getState();

    return builderSecondsLeftWithGraceAtUpdate - ((now - builderMembershipUpdateTime) / 1000);
};

/**
 * What the Builders Club pages check when built or told the membership changed. Those pages are in
 * the normal catalogue too, so it takes no store: the membership is only in the Builders Club
 * catalogue's.
 */
export const hasBuilderSecondsLeft = (): boolean => (getBuilderSecondsLeft(getCatalogStore(CatalogTypeEnum.BuildersClub), performance.now()) > 0);

/**
 * Sets the member and grace flags, and the seconds the header's membership status shows: the
 * membership's while a member, the grace period's while in grace. A trial user sees the status name
 * instead.
 */
export const refreshBuilderStatus = (store: CatalogStoreApi) => {
    const now = performance.now();
    const secondsLeft = getBuilderSecondsLeft(store, now);
    const secondsLeftWithGrace = getBuilderSecondsLeftWithGrace(store, now);
    const isMember = (secondsLeft > 0);
    const isInGrace = (secondsLeftWithGrace > 0);
    const { builderIsMember: wasMember, builderIsInGrace: wasInGrace } = store.getState();

    // The membership has just run out into its grace period, or the grace period has just run out.
    if (wasMember && !isMember && isInGrace) showNotification('builders_club.membership_in_grace');
    else if (wasInGrace && !isInGrace) showNotification('builders_club.membership_expired');

    store.getState().setBuilderStatus(isMember, isInGrace, isMember ? secondsLeft : (isInGrace ? secondsLeftWithGrace : 0), now);
};

/**
 * Once the header is 500 ms old, refreshes it while either countdown is within 200 s of running out
 * (or ran out under 3 s ago), so the last minutes tick.
 */
export const updateBuilderStatus = (store: CatalogStoreApi) => {
    const now = performance.now();

    if ((now - store.getState().builderMembershipDisplayUpdateTime) <= BUILDER_STATUS_REFRESH_INTERVAL) return;

    const secondsLeft = getBuilderSecondsLeft(store, now);
    const secondsLeftWithGrace = getBuilderSecondsLeftWithGrace(store, now);
    const nearExpiry = (seconds: number) => ((seconds > BUILDER_STATUS_REFRESH_PAST) && (seconds < BUILDER_STATUS_REFRESH_WINDOW));

    if (nearExpiry(secondsLeft) || nearExpiry(secondsLeftWithGrace)) refreshBuilderStatus(store);
};

/** The page on show in each catalogue hears the membership changed. */
export const dispatchBuilderSubscriptionUpdated = () => {
    for (const store of getCreatedCatalogStores()) store.getState().activePage?.dispatchWidgetEvent({ type: CatalogWidgetEventEnum.BUILDER_SUBSCRIPTION_UPDATED });
};

/**
 * Whether the user may place Builders Club furni in the room:
 * - a guild room the user does not own needs `builders.club.furniture.placement.group.room.enabled`;
 * - rights below group admin (`roomControllerLevel < 3`) refuse;
 * - once the membership has run out (a trial), the room must have no other users but moderators.
 */
export const getBuilderFurniPlaceableStatus = (store: CatalogStoreApi, now: number = performance.now()): number => {
    const { isRoomOwner, isGuildRoom, controllerLevel, ownRoomIndex, usersByRoomObjectId } = roomStore.getState();

    if (!isRoomOwner && isGuildRoom && (!configBoolean('builders.club.furniture.placement.group.room.enabled'))) return BUILDER_FURNI_PLACEABLE_STATUS_GUILD_ROOM;

    if (Number(controllerLevel) < Number(RoomControllerLevelEnum.GuildAdmin)) return BUILDER_FURNI_PLACEABLE_STATUS_NOT_ROOM_OWNER_OR_GROUP_ADMIN;

    if (getBuilderSecondsLeft(store, now) <= 0) {
        for (const user of Object.values(usersByRoomObjectId)) {
            if ((Number(user.userType) === Number(RoomObjectUserType.User)) && (user.objectId !== ownRoomIndex) && !user.isModerator) return BUILDER_FURNI_PLACEABLE_STATUS_VISITORS_IN_ROOM;
        }
    }

    return BUILDER_FURNI_PLACEABLE_STATUS_OKAY;
};

/** The infostand's place more button checks this. */
export const canPlaceWithBuildersClub = (store: CatalogStoreApi, now: number = performance.now()): boolean => (getBuilderFurniPlaceableStatus(store, now) === BUILDER_FURNI_PLACEABLE_STATUS_OKAY);

/** Checks, in order: no offer, the furni limit, no room, then the room's own checks. */
export const getBuilderFurniPlaceableStatusForOffer = (store: CatalogStoreApi, offer: IPurchasableOffer | undefined): number => {
    if (!offer) return BUILDER_FURNI_PLACEABLE_STATUS_MISSING_OFFER;

    const { builderFurniCount, builderFurniLimit } = store.getState();

    if ((builderFurniCount < 0) || (builderFurniCount >= builderFurniLimit)) return BUILDER_FURNI_PLACEABLE_STATUS_FURNI_LIMIT_REACHED;

    if (!getRoom()) return BUILDER_FURNI_PLACEABLE_STATUS_NOT_IN_ROOM;

    return getBuilderFurniPlaceableStatus(store);
};
