/**
 * The special items display (`SpecialItemsController`) and what its view keeps between openings: the
 * set a `special_items_display/<key>` link opened, its items (from the hotel's
 * `special_items.<key>.items`), the free claim (`special_items.<key>.free_claim`) and its claim
 * state, the items the user has looked at and the carousel (`specialItemsRotation`).
 *
 * An app-wide singleton: the view is hidden rather than disposed, so reopening the same set finds
 * the carousel where it was left; only another key resets it.
 *
 * A free claim unlocks once every item has been visited, whichever of the two (the last visit or the
 * server's "not claimed yet") comes second.
 */
import { createStore } from 'zustand';

import { createSpecialItemsRotation, navigateSpecialItems, nextSpecialItem, previousSpecialItem, SpecialItemsRotation, stepSpecialItemsRotation } from './specialItemsRotation';

/** The only item type that is parsed. */
export const SPECIAL_ITEM_TYPE_FURNI = 'furni';

export const SPECIAL_ITEMS_CLAIM_STATE_NOT_APPLICABLE = 0;
export const SPECIAL_ITEMS_CLAIM_STATE_FETCHING = 1;
export const SPECIAL_ITEMS_CLAIM_STATE_BROWSING = 2;
export const SPECIAL_ITEMS_CLAIM_STATE_CLAIMABLE = 3;
export const SPECIAL_ITEMS_CLAIM_STATE_CLAIMED = 4;

/**
 * A floor furni, found by class name. `productTypeId` is always 1 (a floor item) and `itemTypeId`
 * the furni type id.
 */
export interface SpecialItem {
    index: number;
    itemKey: string;
    /** `special_items.<set>.body.<item>.title`, or the furni's own name when the hotel has none. */
    name: string;
    /** `special_items.<set>.body.<item>.desc`. */
    description: string;
    /** The furni type id. */
    furniTypeId: number;
    /** What the product image renders. */
    className: string;
    colorIndex: number;
}

type State = {
    /** The set the last link named. */
    key: string;
    items: SpecialItem[];
    /** The claim id, `''` for none. */
    freeClaim: string;
    claimState: number;
    /** The set the view was last filled for. */
    displayKey: string;
    visitedItems: boolean[];
    rotation: SpecialItemsRotation;
};

type Actions = {
    /** The set a link opened, with its claim state. */
    setSpecialItems: (key: string, items: SpecialItem[], freeClaim: string, claimState: number) => void;
    /** Fills the view for a new set: pages, elements, visited items and the carousel start over. */
    displaySpecialItems: () => void;
    /** The answer for the free claim, while it is being fetched. */
    setClaimResponse: (claimId: string, hasClaimed: boolean) => void;
    /** The claim was sent. */
    setClaimed: () => void;
    showNextSpecialItem: () => void;
    showPreviousSpecialItem: () => void;
    /** A page button. */
    showSpecialItem: (index: number) => void;
    stepSpecialItems: (deltaTime: number) => void;
};

export const SpecialItemsInitialState: State = {
    key: '',
    items: [],
    freeClaim: '',
    claimState: SPECIAL_ITEMS_CLAIM_STATE_NOT_APPLICABLE,
    displayKey: '',
    visitedItems: [],
    rotation: createSpecialItemsRotation(0),
};

export type SpecialItemsStore = State & Actions;

const markVisited = (visitedItems: boolean[], index: number): boolean[] => {
    if ((index < 0) || (index >= visitedItems.length) || visitedItems[index]) return visitedItems;

    const next = [ ...visitedItems ];

    next[index] = true;

    return next;
};

/** Browsing turns claimable once every item was visited. */
const reevaluateClaimState = (state: Pick<State, 'freeClaim' | 'claimState' | 'visitedItems'>): number => {
    if (!state.freeClaim.length || (state.claimState !== SPECIAL_ITEMS_CLAIM_STATE_BROWSING)) return state.claimState;

    if (!state.visitedItems.length || state.visitedItems.some(visited => !visited)) return state.claimState;

    return SPECIAL_ITEMS_CLAIM_STATE_CLAIMABLE;
};

export const createSpecialItemsStore = () => createStore<SpecialItemsStore>()((set, get) => {
    /** Sets the selected page and marks the item visited, around the carousel's own change. */
    const navigate = (move: (rotation: SpecialItemsRotation, total: number) => SpecialItemsRotation) => {
        const { items, rotation, visitedItems, freeClaim, claimState } = get();

        if (!items.length) return;

        const next = move(rotation, items.length);
        const visited = markVisited(visitedItems, next.target);

        set({ rotation: next, visitedItems: visited, claimState: reevaluateClaimState({ freeClaim, claimState, visitedItems: visited }) });
    };

    return {
        ...SpecialItemsInitialState,
        setSpecialItems: (key, items, freeClaim, claimState) => set({ key, items, freeClaim, claimState }),
        displaySpecialItems: () => {
            const { key, displayKey, items, freeClaim, claimState, visitedItems } = get();

            if (key === displayKey) {
                // Only the claim state.
                set({ claimState: reevaluateClaimState({ freeClaim, claimState, visitedItems }) });

                return;
            }

            // Nothing visited but the first item, which the carousel starts on.
            const visited = markVisited(new Array<boolean>(items.length).fill(false), 0);

            set({
                displayKey: key,
                visitedItems: visited,
                rotation: createSpecialItemsRotation(items.length),
                claimState: reevaluateClaimState({ freeClaim, claimState, visitedItems: visited }),
            });
        },
        setClaimResponse: (claimId, hasClaimed) => {
            const { freeClaim, claimState, visitedItems } = get();

            if ((claimId !== freeClaim) || (claimState !== SPECIAL_ITEMS_CLAIM_STATE_FETCHING)) return;

            const next = hasClaimed ? SPECIAL_ITEMS_CLAIM_STATE_CLAIMED : SPECIAL_ITEMS_CLAIM_STATE_BROWSING;

            set({ claimState: reevaluateClaimState({ freeClaim, claimState: next, visitedItems }) });
        },
        setClaimed: () => set({ claimState: SPECIAL_ITEMS_CLAIM_STATE_CLAIMED }),
        showNextSpecialItem: () => navigate(nextSpecialItem),
        showPreviousSpecialItem: () => navigate(previousSpecialItem),
        showSpecialItem: index => navigate(rotation => navigateSpecialItems(rotation, index)),
        stepSpecialItems: (deltaTime) => {
            const { rotation, items } = get();

            if (!rotation.animating) return;

            set({ rotation: stepSpecialItemsRotation(rotation, deltaTime, items.length) });
        },
    };
});

export const specialItemsStore = createSpecialItemsStore();
