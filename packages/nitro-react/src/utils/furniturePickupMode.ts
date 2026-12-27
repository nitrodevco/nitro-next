/** The pickup modes: none, eject someone else's furni, pick up your own. */
export const PICKUP_NONE = 0;
export const PICKUP_EJECT = 1;
export const PICKUP_FULL = 2;

export type FurniturePickupModeInput = {
    playTestMode: boolean;
    isStickie: boolean;
    isOwner: boolean;
    isRoomOwner: boolean;
    /** `roomControllerLevel >= 3`. */
    isGuildAdmin: boolean;
    /** Security level 5. */
    isAnyRoomController: boolean;
    /** Takes somebody else's furni into their own inventory (`room.furni.steal`); level 5 without permission nodes. */
    canStealFurni: boolean;
    isBuildersClub: boolean;
};

/**
 * Whether the infostand offers "Pick up" or "Eject". Turbo puts the furni in the clicker's inventory
 * only with `room.furni.steal`, else returns it to its owner, so staff without it are offered
 * "Eject", unlike Flash. A server that sends no permission nodes leaves `canStealFurni` at level 5,
 * Flash's choice exactly. A Builders Club furni goes back to the club whoever takes it, so it keeps
 * "Pick up".
 */
export const getFurniturePickupMode = (input: FurniturePickupModeInput): number => {
    if (input.playTestMode || input.isStickie) return PICKUP_NONE;

    if (input.isOwner || (input.isBuildersClub ? input.isAnyRoomController : input.canStealFurni)) return PICKUP_FULL;

    if (input.isRoomOwner || input.isGuildAdmin || input.isAnyRoomController) return PICKUP_EJECT;

    return PICKUP_NONE;
};
