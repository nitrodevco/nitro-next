/**
 * What the wired cinematic camera takes from the user while it has the room's camera, and the one
 * place the rest of the client reads it. `CinematicCamera` writes it; a new room starts with nothing
 * taken.
 */
import { StateCreator } from 'zustand';

export interface RoomCinematicState {
    /** From the camera being taken until it is back where it was; the toolbar's extensions go by it. */
    cinematicControlled: boolean;
    /** The sequence is running: over as soon as the camera starts on its way back. */
    cinematicRunning: boolean;
    /** The sequence leaves the room's chat bubbles showing. */
    cinematicRoomSpeechVisible: boolean;
    /** The sequence leaves the chat input open. */
    cinematicChatAllowed: boolean;
    /** Anyone may skip the sequence. */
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
