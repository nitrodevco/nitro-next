/**
 * The paid name change: the offer and reserved names as the server pushes them, and the window's
 * state. The state outlives the window: a change or a release sent before the window closed is still
 * answered.
 *
 * Also the pure rules the window and the commands share. Only `paidNameChangeCommands` and the
 * handlers write the state.
 */
import type { IPaidNameChangeOffer, IReservedName } from '@nitrodevco/nitro-packets';
import type { StateCreator } from 'zustand';

/** The window's frame, which `open` brings to the front when it is up already. */
export const PAID_NAME_CHANGE_FRAME_ID = 'paid_name_change';

/**
 * `CheckUserNameResultMessageEvent`'s codes. 1 and 2 both mean too short here, though the free name
 * change calls 2 a bad format. The last is a change the hotel does not allow on the account.
 */
export const PAID_NAME_CHANGE_CHECK_RESULT = {
    Available: 0,
    TooShort: 1,
    InvalidFormat: 2,
    TooLong: 3,
    Invalid: 4,
    InUse: 5,
    ChangeNotAllowed: 6,
} as const;

/** What a change needs, in the order the requirements panel lists them; the first unmet one blocks. */
export const PAID_NAME_CHANGE_REQUIREMENTS = [ 'cooldown', 'club', 'funds', 'slots' ] as const;

export type PaidNameChangeRequirement = typeof PAID_NAME_CHANGE_REQUIREMENTS[number];

/**
 * What keeps a change from being made: an unmet requirement, a banned account, no offer, or what is
 * still to arrive.
 */
export type PaidNameChangeBlocker = PaidNameChangeRequirement | 'banned' | 'unavailable' | 'loading';

/** What the purse holds that a price is paid from. */
export interface PaidNameChangePurse {
    credits: number;
    activityPoints: Readonly<Record<number, number>>;
}

/** Each requirement met or not, and what blocks a change, if anything. */
export interface PaidNameChangeRequirements {
    met: Readonly<Record<PaidNameChangeRequirement, boolean>>;
    blocker: PaidNameChangeBlocker | undefined;
}

/**
 * `reservedNameCount` is `null` until a list has arrived.
 *
 * - Met: no cooldown left; Habbo Club; the credits and the activity points of the offer's type each
 *   free or in the purse; no limit on reserved names (0) or fewer than it held.
 * - Blocked by the first that applies: no offer (`unavailable`), a banned account, a limit with no
 *   list yet (`loading`), else the first requirement unmet in `PAID_NAME_CHANGE_REQUIREMENTS` order.
 *
 * Flash is also `loading` while the catalogue has no purse to pay a price from; here the purse is
 * always there, at 0 until the server's balances arrive.
 */
export const getPaidNameChangeRequirements = (offer: IPaidNameChangeOffer | null, reservedNameCount: number | null, hasClub: boolean, purse: PaidNameChangePurse): PaidNameChangeRequirements => {
    const met = {
        cooldown: !!offer && (offer.cooldownDays <= 0),
        club: hasClub,
        funds: !!offer
            && ((offer.credits <= 0) || (purse.credits >= offer.credits))
            && ((offer.activityPoints <= 0) || ((purse.activityPoints[offer.activityPointType] ?? 0) >= offer.activityPoints)),
        slots: !!offer && ((offer.reservedNamesLimit <= 0) || ((reservedNameCount !== null) && (reservedNameCount < offer.reservedNamesLimit))),
    };

    let blocker: PaidNameChangeBlocker | undefined;

    if (!offer) blocker = 'unavailable';
    else if (offer.banned) blocker = 'banned';
    else if ((reservedNameCount === null) && (offer.reservedNamesLimit > 0)) blocker = 'loading';
    else blocker = PAID_NAME_CHANGE_REQUIREMENTS.find(requirement => !met[requirement]);

    return { met, blocker };
};

/**
 * Whether the answer to a check makes `name` (the answer's spelling) one the user may change to.
 * Free by the server's word; or, when the server calls it in use or not a name, one of the user's
 * reserved names (as spelled) or the user's own name in other case. Too short, too long or a change
 * not allowed stays refused.
 */
export const isPaidNameChangeNameAvailable = (resultCode: number, name: string, reservedNames: readonly IReservedName[] | null, userName: string): boolean => {
    if (resultCode === PAID_NAME_CHANGE_CHECK_RESULT.Available) return true;

    if ((resultCode !== PAID_NAME_CHANGE_CHECK_RESULT.InUse) && (resultCode !== PAID_NAME_CHANGE_CHECK_RESULT.Invalid)) return false;

    const reserved = !!reservedNames?.some(reservedName => reservedName.name === name);
    const ownInOtherCase = (name.toLowerCase() === userName.toLowerCase()) && (name !== userName);

    return reserved || ownInOtherCase;
};

/** Nothing under way, a check of `name` sent, `name` checked and free, a change sent, a release sent. */
export type PaidNameChangeState =
    | { kind: 'idle' }
    | { kind: 'checking'; name: string }
    | { kind: 'checked'; name: string }
    | { kind: 'purchasing' }
    | { kind: 'releasing' };

type State = {
    /** The last offer, `null` until one arrives; the window is `available` only with one. */
    paidNameChangeOffer: IPaidNameChangeOffer | null;
    /** The user's reserved names, as the last list gave them; `null` until one arrives. */
    reservedNames: IReservedName[] | null;
    paidNameChangeState: PaidNameChangeState;
    /** What `name_status` says; empty for its default. */
    paidNameChangeMessage: string;
    /** What the `new_name` field holds. */
    paidNameChangeInput: string;
    /** The reserved names show in place of the name form and the preview. */
    paidNameChangeReservations: boolean;
};

type Actions = {
    setPaidNameChangeOffer: (offer: IPaidNameChangeOffer) => void;
    setReservedNames: (reservedNames: IReservedName[]) => void;
    /** Any of the state, message, field and face at once. */
    updatePaidNameChange: (update: Partial<Pick<State, 'paidNameChangeState' | 'paidNameChangeMessage' | 'paidNameChangeInput' | 'paidNameChangeReservations'>>) => void;
};

export const UserPaidNameChangeSliceInitialState: State = {
    paidNameChangeOffer: null,
    reservedNames: null,
    paidNameChangeState: { kind: 'idle' },
    paidNameChangeMessage: '',
    paidNameChangeInput: '',
    paidNameChangeReservations: false,
};

export type UserPaidNameChangeSlice = State & Actions;

export const createUserPaidNameChangeSlice: StateCreator<UserPaidNameChangeSlice, [], [], UserPaidNameChangeSlice> = set => ({
    ...UserPaidNameChangeSliceInitialState,
    setPaidNameChangeOffer: paidNameChangeOffer => set({ paidNameChangeOffer }),
    setReservedNames: reservedNames => set({ reservedNames }),
    updatePaidNameChange: update => set(update),
});
