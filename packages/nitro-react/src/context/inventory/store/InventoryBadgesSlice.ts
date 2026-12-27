/**
 * The inventory's badges (`BadgesModel`): every badge the user owns, which are worn (at most five),
 * which one is selected, and whether the list has been asked for and has arrived.
 *
 * - `initBadges` takes a complete `BadgesMessage` (fragments joined) and replaces the list, one
 *   entry per code: a code the server repeats is kept once, where it first appeared. A badge the
 *   unseen item tracker names (category 4, by badge id) goes to the front, so the new ones end up in
 *   reverse; every other one to the back.
 * - `updateBadge` updates a held code in place and puts it on or takes it off to match `wear`; a new
 *   one goes to the front when unseen and to the back otherwise, and is put on when `wear` says so.
 *   `HabboUserBadges` for the user calls it with `wear` for each worn badge, which is the only thing
 *   that fills the worn list that `initBadges` empties. `BadgeReceived` and an achievement level-up
 *   call it with `wear` false.
 * - A badge's unseen mark is fixed when the badge is made, from the tracker at that moment, and
 *   cleared only by `resetBadgesUnseen`. An update to a held badge keeps its mark.
 * - `removeBadge` takes the badge off first, so a worn badge that goes does not leave a hole in the
 *   worn list.
 * - The worn list is its own order, capped at `INVENTORY_MAX_ACTIVE_BADGES`;
 *   `inventoryBadgeCommands.saveInventoryBadgeSelection` tells the server.
 * - A thumb's look (green while unseen, outline only on the selected one) is set only on a thumb
 *   window that exists. The window is made the first time the badge goes into a grid and keeps the
 *   layout's grey and outlined look, so every thumb opens outlined until the next click reaches the
 *   windows made by then (`badgeThumbWindows` / `badgeThumbLooks`). An unseen mark that changes on a
 *   made window re-applies that thumb's look.
 *
 * `badgeCodes` stays the plain code list the catalogue's badge display page reads.
 */
import { isBadgeRarityStandaloneTier } from '@nitrodevco/nitro-api';
import { IInventoryBadge } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

import { InventoryUnseenSlice, isUnseenItem, UnseenItemCategory } from './InventoryUnseenSlice';

export const INVENTORY_MAX_ACTIVE_BADGES = 5;

/** What `getBadges` is filtered by. */
export const INVENTORY_BADGES_ALL = -1;
export const INVENTORY_BADGES_INACTIVE = 0;
export const INVENTORY_BADGES_ACTIVE = 1;

/**
 * What selection puts on a thumb's window: the background by the unseen mark, the outline by the
 * selection.
 */
export interface InventoryBadgeThumbLook {
    selected: boolean;
    unseen: boolean;
}

/** A badge, without the window Flash's carries. */
export interface InventoryBadge {
    /** The badge's code; the numeric id is `badgeNumberId`. */
    code: string;
    badgeNumberId: number;
    ownerCount: number;
    rarityId: number;
    /** Fixed when the badge is made, cleared by `resetBadgesUnseen`. */
    isUnseen: boolean;
}

type State = {
    /** Every owned badge in `getBadges(BADGES_ALL)` order. */
    badges: InventoryBadge[];
    /** The codes alone, what the catalogue's badge page reads. */
    badgeCodes: string[];
    /** The worn badges' codes, in the order they are worn. */
    wornBadgeCodes: string[];
    /** The selected badge's code, '' for none. */
    selectedBadgeCode: string;
    /** `GetBadges` has been sent. */
    badgesRequested: boolean;
    /**
     * A whole `BadgesMessage` has arrived. A badge added on its own before then (`BadgeReceived`, an
     * achievement level) does not count.
     */
    badgesInitialized: boolean;
    /** The badges whose thumb window has been made. */
    badgeThumbWindows: string[];
    /** The look selection last put on a made thumb; none while it keeps the layout's. */
    badgeThumbLooks: Record<string, InventoryBadgeThumbLook>;
};

type Actions = {
    /** Takes every fragment of a `BadgesMessage`, in order. */
    initBadges: (badges: IInventoryBadge[]) => void;
    /** Adds or updates one badge, worn or not as `wear` says. */
    updateBadge: (badge: IInventoryBadge, wear: boolean) => void;
    /** Takes it off first. */
    removeBadge: (code: string) => void;
    /** The caller sends the selection to the server afterwards. */
    toggleBadgeWearing: (code: string) => void;
    /** '' removes the selection. */
    selectBadge: (code: string) => void;
    setBadgesRequested: () => void;
    /** Clears every badge's `isUnseen`. */
    resetBadgesUnseen: () => void;
    /** The thumbs the grids have now made. */
    markBadgeThumbWindows: (codes: readonly string[]) => void;
};

export const InventoryBadgesSliceInitialState: State = {
    badges: [],
    badgeCodes: [],
    wornBadgeCodes: [],
    selectedBadgeCode: '',
    badgesRequested: false,
    badgesInitialized: false,
    badgeThumbWindows: [],
    badgeThumbLooks: {},
};

export type InventoryBadgesSlice = State & Actions;

const toBadge = (badge: IInventoryBadge, isUnseen: boolean): InventoryBadge => ({ code: badge.badgeCode, badgeNumberId: badge.badgeId, ownerCount: badge.ownerCount, rarityId: badge.badgeRarityId, isUnseen });

export const createInventoryBadgesSlice: StateCreator<InventoryBadgesSlice & InventoryUnseenSlice, [], [], InventoryBadgesSlice> = (set, get) => ({
    ...InventoryBadgesSliceInitialState,
    initBadges: (incoming) => {
        const { unseenItems } = get();
        const badges: InventoryBadge[] = [];
        const seen = new Set<string>();

        for (const badge of incoming) {
            if (seen.has(badge.badgeCode)) continue;

            seen.add(badge.badgeCode);

            const isUnseen = isUnseenItem(unseenItems, UnseenItemCategory.BADGE, badge.badgeId);

            if (isUnseen) badges.unshift(toBadge(badge, true));
            else badges.push(toBadge(badge, false));
        }

        // A reset clears the worn list and the selection with the badges themselves, and their
        // windows.
        set({ badges, badgeCodes: badges.map(badge => badge.code), wornBadgeCodes: [], selectedBadgeCode: '', badgesInitialized: true, badgeThumbWindows: [], badgeThumbLooks: {} });
    },
    updateBadge: (incoming, wear) => set((x) => {
        const index = x.badges.findIndex(held => held.code === incoming.badgeCode);

        if (index !== -1) {
            const held = x.badges[index];
            // Updates the owner count and rarity. The numeric id is kept once known
            // (`HabboUserBadges` sends none) and the mark stays as it was.
            const badge: InventoryBadge = { ...held, ownerCount: incoming.ownerCount, rarityId: incoming.badgeRarityId, badgeNumberId: (held.badgeNumberId > 0) ? held.badgeNumberId : incoming.badgeId };
            const worn = x.wornBadgeCodes.includes(badge.code);
            // Put on, or taken off, to match `wear`.
            const wornBadgeCodes = (worn === wear) ? x.wornBadgeCodes : (wear ? [ ...x.wornBadgeCodes, badge.code ] : x.wornBadgeCodes.filter(code => code !== badge.code));

            return { badges: x.badges.map((other, at) => ((at === index) ? badge : other)), wornBadgeCodes };
        }

        // A new badge asks the unseen tracker once, and is worn if the message says so.
        const unseen = isUnseenItem(x.unseenItems, UnseenItemCategory.BADGE, incoming.badgeId);
        const badge = toBadge(incoming, unseen);
        const badges = unseen ? [ badge, ...x.badges ] : [ ...x.badges, badge ];

        return { badges, badgeCodes: badges.map(held => held.code), wornBadgeCodes: wear ? [ ...x.wornBadgeCodes, badge.code ] : x.wornBadgeCodes };
    }),
    removeBadge: code => set((x) => {
        if (!x.badges.some(badge => badge.code === code)) return x;

        const badges = x.badges.filter(badge => badge.code !== code);

        return {
            badges,
            badgeCodes: badges.map(badge => badge.code),
            wornBadgeCodes: x.wornBadgeCodes.filter(worn => worn !== code),
            selectedBadgeCode: (x.selectedBadgeCode === code) ? '' : x.selectedBadgeCode,
            badgeThumbWindows: x.badgeThumbWindows.filter(made => made !== code),
        };
    }),
    toggleBadgeWearing: code => set((x) => {
        if (!x.badges.some(badge => badge.code === code)) return x;

        if (x.wornBadgeCodes.includes(code)) return { wornBadgeCodes: x.wornBadgeCodes.filter(worn => worn !== code) };

        // Nothing is put on once five are on.
        if (x.wornBadgeCodes.length >= INVENTORY_MAX_ACTIVE_BADGES) return x;

        return { wornBadgeCodes: [ ...x.wornBadgeCodes, code ] };
    }),
    // The new look reaches only the thumbs already made.
    selectBadge: selectedBadgeCode => set(x => ({
        selectedBadgeCode,
        badgeThumbLooks: Object.fromEntries(x.badgeThumbWindows.map(code => [ code, { selected: code === selectedBadgeCode, unseen: !!x.badges.find(badge => badge.code === code)?.isUnseen } ])),
    })),
    setBadgesRequested: () => set({ badgesRequested: true }),
    resetBadgesUnseen: () => set((x) => {
        if (!x.badges.some(badge => badge.isUnseen)) return x;

        // A changed unseen mark re-applies that thumb's look, if it has been made.
        const badgeThumbLooks = { ...x.badgeThumbLooks };

        for (const badge of x.badges) {
            if (badge.isUnseen && x.badgeThumbWindows.includes(badge.code)) badgeThumbLooks[badge.code] = { selected: badge.code === x.selectedBadgeCode, unseen: false };
        }

        return { badges: x.badges.map(badge => (badge.isUnseen ? { ...badge, isUnseen: false } : badge)), badgeThumbLooks };
    }),
    markBadgeThumbWindows: codes => set((x) => {
        const made = codes.filter(code => !x.badgeThumbWindows.includes(code));

        return made.length ? { badgeThumbWindows: [ ...x.badgeThumbWindows, ...made ] } : x;
    }),
});

export const getInventoryBadges = (badges: readonly InventoryBadge[], wornBadgeCodes: readonly string[], filter: number): InventoryBadge[] => {
    if (filter === INVENTORY_BADGES_ALL) return [ ...badges ];

    if (filter === INVENTORY_BADGES_ACTIVE) return wornBadgeCodes.flatMap(code => badges.filter(badge => badge.code === code));

    return badges.filter(badge => !wornBadgeCodes.includes(badge.code));
};

/** The badge kinds, as `filter.options` lists them. */
export const INVENTORY_BADGE_FILTER_ALL = 0;
export const INVENTORY_BADGE_FILTER_NORMAL = 1;
export const INVENTORY_BADGE_FILTER_ACHIEVEMENTS = 2;

/** An achievement badge is one whose code carries this prefix. */
const ACHIEVEMENT_BADGE_PREFIX = 'ACH_';

/** The two rarity entries that are not a tier: everything, and the tiers folded into "common". */
export const INVENTORY_BADGE_RARITY_ALL = -1;
export const INVENTORY_BADGE_RARITY_COMMON = -2;

/** A tier with a tag of its own rather than one shown as common. */
export const isInventoryBadgeRarityStandalone = (rarityId: number, uncommonEnabled: boolean): boolean => isBadgeRarityStandaloneTier(rarityId, uncommonEnabled);

/**
 * Only the standalone tiers the owned badges use get an entry of their own, ascending; every badge
 * below that bar is counted into the one "common" group instead, which is what `hasCommonGroup`
 * reports.
 */
export const getInventoryBadgeRarityIds = (badges: readonly InventoryBadge[], uncommonEnabled: boolean): { rarityIds: number[]; hasCommonGroup: boolean } => {
    const rarityIds = new Set<number>();
    let hasCommonGroup = false;

    for (const badge of badges) {
        if (!isInventoryBadgeRarityStandalone(badge.rarityId, uncommonEnabled)) hasCommonGroup = true;
        else rarityIds.add(badge.rarityId);
    }

    return { rarityIds: [ ...rarityIds ].sort((a, b) => a - b), hasCommonGroup };
};

/**
 * A badge has to pass the kind menu, the rarity menu and the search box. The rarity's "common" entry
 * keeps exactly the badges no standalone tier claims.
 */
export const passInventoryBadgeFilter = (badge: InventoryBadge, kind: number, rarityId: number, uncommonEnabled: boolean, text: string, name: string, description: string): boolean => {
    const isAchievement = badge.code.startsWith(ACHIEVEMENT_BADGE_PREFIX);

    if ((kind === INVENTORY_BADGE_FILTER_NORMAL) && isAchievement) return false;

    if ((kind === INVENTORY_BADGE_FILTER_ACHIEVEMENTS) && !isAchievement) return false;

    if (rarityId === INVENTORY_BADGE_RARITY_COMMON) {
        if (isInventoryBadgeRarityStandalone(badge.rarityId, uncommonEnabled)) return false;
    } else if ((rarityId !== INVENTORY_BADGE_RARITY_ALL) && (badge.rarityId !== rarityId)) {
        return false;
    }

    if (!text) return true;

    const needle = text.toLowerCase();

    return name.toLowerCase().includes(needle) || description.toLowerCase().includes(needle);
};

/** The rarity menu only does anything past two entries. */
export const isInventoryBadgeRarityFilterEnabled = (rarityIds: readonly number[]): boolean => rarityIds.length > 2;
