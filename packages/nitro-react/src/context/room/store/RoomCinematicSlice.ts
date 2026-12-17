/**
 * What the wired cinematic camera (build 140's `UnknownClass_0e5e59`) takes from the user while it has
 * the room's camera - the one place the rest of the client reads it. `CinematicCamera` writes it; a
 * new room starts with nothing taken.
 */
import { StateCreator } from 'zustand';

export interface RoomCinematicState {
    /** `RoomEngine.unk_bbcc42`: from the camera being taken until it is back where it was; what the toolbar's extensions go by. */
    cinematicControlled: boolean;
    /** `unk_67f7d0`: the sequence is running - over as soon as the camera starts on its way back. */
    cinematicRunning: boolean;
    /** `unk_47f224`: the sequence leaves the room's chat bubbles showing. */
    cinematicRoomSpeechVisible: boolean;
    /** `unk_b3f78d`: the sequence leaves the chat input open. */
    cinematicChatAllowed: boolean;
    /** `unk_4459c0`: anyone may skip the sequence. */
    cinematicSkipAllowed: boolean;
}

type Actions = {
    setCinematicState: (state: Partial<RoomCinematicState>) => void;
};

export const RoomCinematicSliceInitialState: RoomCinematicState = {
    cinematicControlled: false,
    cinematicRunning: false,
    cinematicRoomSpeechVisible: false,
    cinematicChatAllowed: false,
    cinematicSkipAllowed: false,
};

export type RoomCinematicSlice = RoomCinematicState & Actions;

export const createRoomCinematicSlice: StateCreator<RoomCinematicSlice, [], [], RoomCinematicSlice> = set => ({
    ...RoomCinematicSliceInitialState,
    setCinematicState: state => set(state),
});
