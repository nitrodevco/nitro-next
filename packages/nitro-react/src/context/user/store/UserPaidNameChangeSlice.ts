/**
 * Build 116's paid name change - what its controller (`UnknownClass_865deb`, which
 * `HabboAvatarEditorManager.initComponent` makes) holds between packets: the offer and the
 * reserved names as the server pushes them, and the window's state, its message and the text of its
 * `new_name` field. The state outlives the window: a change or a release sent before the window
 * closed is still answered.
 *
 * Only `paidNameChangeCommands` and the handlers write it; the window
 * (`views/avatar-editor/PaidNameChangeView`) reads it.
 */
import { IPaidNameChangeOffer, IReservedName } from '@nitrodevco/nitro-packets';
import { StateCreator } from 'zustand';

/** The window's frame, which `open` brings to the front when it is up already (`_window.activate()`). */
export const PAID_NAME_CHANGE_FRAME_ID = 'paid_name_change';

/**
 * `_state`: nothing under way, a check of `name` sent, `name` checked and free, a change sent, a
 * release sent.
 */
export type PaidNameChangeState =
    | { kind: 'idle' }
    | { kind: 'checking'; name: string }
    | { kind: 'checked'; name: string }
    | { kind: 'purchasing' }
    | { kind: 'releasing' };

type State = {
    /** `_ownOffer`: the last offer, `null` until one arrives - the window is `available` only with one. */
    paidNameChangeOffer: IPaidNameChangeOffer | null;
    /** `unk_18a8fb`: the user's reserved names, as the last list gave them. */
    reservedNames: IReservedName[];
    paidNameChangeState: PaidNameChangeState;
    /** `_message`: what `name_status` says over the reason a change is blocked; empty for that reason. */
    paidNameChangeMessage: string;
    /** `_input.text`: what the `new_name` field holds. */
    paidNameChangeInput: string;
};

type Actions = {
    setPaidNameChangeOffer: (offer: IPaidNameChangeOffer) => void;
    setReservedNames: (reservedNames: IReservedName[]) => void;
    /** The state, the message and the field, any of them at once. */
    updatePaidNameChange: (update: Partial<Pick<State, 'paidNameChangeState' | 'paidNameChangeMessage' | 'paidNameChangeInput'>>) => void;
};

export const UserPaidNameChangeSliceInitialState: State = {
    paidNameChangeOffer: null,
    reservedNames: [],
    paidNameChangeState: { kind: 'idle' },
    paidNameChangeMessage: '',
    paidNameChangeInput: '',
};

export type UserPaidNameChangeSlice = State & Actions;

export const createUserPaidNameChangeSlice: StateCreator<UserPaidNameChangeSlice, [], [], UserPaidNameChangeSlice> = set => ({
    ...UserPaidNameChangeSliceInitialState,
    setPaidNameChangeOffer: paidNameChangeOffer => set({ paidNameChangeOffer }),
    setReservedNames: reservedNames => set({ reservedNames }),
    updatePaidNameChange: update => set(update),
});
