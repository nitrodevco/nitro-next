/**
 * What the paid name change's window and commands share: a change's result codes, the bounds of a
 * name and what is enabled.
 *
 * Pure: the state, whether a change is blocked and the lengths are passed in.
 */
import type { PaidNameChangeState } from '#base/context/user';

/** A change's result (`PaidNameChangeResultMessage.result`). */
export const PAID_NAME_CHANGE_RESULT = {
    Success: 1,
    InvalidName: 2,
    NameInUse: 3,
    NameReserved: 4,
    NotAllowed: 5,
    NoHabboClub: 6,
    Banned: 9,
} as const;

/** The configuration's bounds of a name's length, and the defaults for a hotel that sets neither. */
export const PAID_NAME_CHANGE_MIN_LENGTH_KEY = 'register.name.min_length';
export const PAID_NAME_CHANGE_MAX_LENGTH_KEY = 'register.name.max_length';
export const PAID_NAME_CHANGE_MIN_LENGTH = 3;
export const PAID_NAME_CHANGE_MAX_LENGTH = 15;

/** What is enabled and shown. */
export interface PaidNameChangeControls {
    /** `new_name`: nothing blocks a change and nothing is under way. */
    nameEnabled: boolean;
    /** `available_icon` shown and `purchase_name` enabled: the name in the field was checked and is free. */
    checked: boolean;
    /** `check_name`: as `new_name`, not checked yet, the trimmed name at least `minLength` long. */
    checkEnabled: boolean;
    /** `free_name`: a reserved name to release and nothing under way. */
    releaseEnabled: boolean;
}

/** A check, a change or a release under way is busy; a reason to block a change is `blocked`. */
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
