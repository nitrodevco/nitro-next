/**
 * How build 116's paid name change window decides what it shows - its controller
 * (`UnknownClass_865deb`)'s result codes (`bre`), why a change is blocked (`unk_15af1e`), the price
 * (`price`), whether a checked name is free (`unk_0586b5`), what `refresh` enables and what a
 * failed change says (`unk_399b3d`).
 *
 * Pure: the texts come through `localize` (a key and build 116's English for it); the club, the
 * user's name and what the store holds are passed in, so the window and the commands share them.
 */
import type { IPaidNameChangeOffer, IReservedName } from '@nitrodevco/nitro-packets';

import type { PaidNameChangeState } from '#base/context/user';

/** `bre`: a change's result (`PaidNameChangeResultMessage.result`). */
export const PAID_NAME_CHANGE_RESULT = {
    Success: 1,
    InvalidName: 2,
    NameInUse: 3,
    NameReserved: 4,
    NotAllowed: 5,
    NoHabboClub: 6,
    Banned: 9,
} as const;

/** `nameLength`: the configuration's bounds of a name (`register.name.<min|max>_length`), and its defaults for a hotel that sets neither. */
export const PAID_NAME_CHANGE_MIN_LENGTH_KEY = 'register.name.min_length';
export const PAID_NAME_CHANGE_MAX_LENGTH_KEY = 'register.name.max_length';
export const PAID_NAME_CHANGE_MIN_LENGTH = 3;
export const PAID_NAME_CHANGE_MAX_LENGTH = 15;

/** `CheckUserNameResultMessageEvent.obf_ob`: the name is free. */
const CHECK_NAME_FREE = 0;

/** The activity point type `price` calls "diamonds" when the catalogue has no name for it. */
const DIAMONDS_TYPE = 5;

/** `localize(key, fallback)`: the hotel's text for the key, else build 116's English. */
export type PaidNameChangeLocalize = (key: string, fallback: string) => string;

/**
 * `unk_15af1e`: why a change is blocked, the first that applies - no offer, a banned account, a
 * cooldown, no Habbo Club, as many reserved names as the offer's limit (0 is none) - or `''` when
 * nothing blocks it.
 */
export const paidNameChangeBlockReason = (offer: IPaidNameChangeOffer | null, hasClub: boolean, reservedNameCount: number, localize: PaidNameChangeLocalize): string => {
    if (!offer) return localize('avatareditor.name.unavailable', 'Username changes are unavailable.');

    if (offer.banned) return localize('profile.namechange.banned', 'Your account cannot change its username.');

    if (offer.cooldownDays > 0) return localize('avatareditor.name.cooldown', 'You can change your username in %days% day(s).').replace('%days%', String(offer.cooldownDays));

    if (!hasClub) return localize('avatareditor.name.hc_required', 'You need Habbo Club to change your username.');

    if ((offer.reservedNamesLimit > 0) && (reservedNameCount >= offer.reservedNamesLimit)) return localize('avatareditor.name.reserved_limit', 'Release a reserved name before changing your username.');

    return '';
};

/**
 * `price`: "n credits" and "n <activity points>" joined with " + ", or free - the activity points
 * by the catalogue's name for their type (`activityPointName`, `getActivityPointName`), else
 * "diamonds" for type 5 and "points" for any other. Empty without an offer.
 */
export const paidNameChangePrice = (offer: IPaidNameChangeOffer | null, activityPointName: string, localize: PaidNameChangeLocalize): string => {
    if (!offer) return '';

    const credits = localize('purse.coins', 'credits');
    const points = activityPointName || ((offer.activityPointType === DIAMONDS_TYPE) ? 'diamonds' : 'points');
    const parts: string[] = [];

    if (offer.credits > 0) parts.push(`${offer.credits} ${credits}`);

    if (offer.activityPoints > 0) parts.push(`${offer.activityPoints} ${points}`);

    return parts.join(' + ') || localize('avatareditor.name.free', 'Free');
};

/**
 * `unk_0586b5`: whether the answer to a check makes `name` - the answer's spelling - one the user
 * may change to: the server says it is free, it is one of the user's reserved names, or it is the
 * user's own name in other case.
 */
export const isPaidNameChangeNameFree = (resultCode: number, name: string, reservedNames: readonly IReservedName[], userName: string): boolean => (resultCode === CHECK_NAME_FREE)
    || reservedNames.some(reserved => reserved.name === name)
    || ((name.toLowerCase() === userName.toLowerCase()) && (name !== userName));

/** What `refresh` enables and shows. */
export interface PaidNameChangeControls {
    /** `new_name`: nothing blocks a change and nothing is under way. */
    nameEnabled: boolean;
    /** `available_icon` shown and `purchase_name` enabled: the name in the field was checked and is free. */
    checked: boolean;
    /** `check_name`: as `new_name`, not checked yet, the trimmed name at least `minLength` long. */
    checkEnabled: boolean;
    /** `reserved_names` and `free_name`: a reserved name to release and nothing under way. */
    releaseEnabled: boolean;
}

/** `refresh`: a check, a change or a release under way is busy; a reason to block a change is `blocked`. */
export const paidNameChangeControls = (kind: PaidNameChangeState['kind'], blocked: boolean, reservedNameCount: number, nameLength: number, minLength: number): PaidNameChangeControls => {
    const busy = (kind !== 'idle') && (kind !== 'checked');
    const nameEnabled = !busy && !blocked;
    const checked = nameEnabled && (kind === 'checked');

    return {
        nameEnabled,
        checked,
        checkEnabled: nameEnabled && !checked && (nameLength >= minLength),
        releaseEnabled: !busy && (reservedNameCount > 0),
    };
};

/** `unk_399b3d`: what a change that did not succeed says - a name in use or reserved is unavailable, anything else failed. */
export const paidNameChangeFailureText = (result: number, localize: PaidNameChangeLocalize): string => (((result === PAID_NAME_CHANGE_RESULT.NameInUse) || (result === PAID_NAME_CHANGE_RESULT.NameReserved))
    ? localize('avatareditor.name.invalid', 'This username is unavailable. Try another.')
    : localize('avatareditor.name.purchase_failed', 'Your username could not be changed.'));
