/**
 * What build 128's paid name change controller (`_unmatched/UnknownClass_b2d590`) shares between its
 * window and its commands: a change's result codes (`Wre`), the bounds of a name (`nameLength`) and
 * what `refresh` enables.
 *
 * Pure: the state, whether a change is blocked and the lengths are passed in.
 */
import type { PaidNameChangeState } from '#base/context/user';

/** `Wre`: a change's result (`PaidNameChangeResultMessage.result`). */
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

/** What `refresh` enables and shows. */
export interface PaidNameChangeControls {
    /** `new_name`: nothing blocks a change and nothing is under way. */
    nameEnabled: boolean;
    /** `available_icon` shown and `purchase_name` enabled: the name in the field was checked and is free. */
    checked: boolean;
    /** `check_name`: as `new_name`, not checked yet, the trimmed name at least `minLength` long. */
    checkEnabled: boolean;
    /** `free_name` (`unk_94ab32`): a reserved name to release and nothing under way. */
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
