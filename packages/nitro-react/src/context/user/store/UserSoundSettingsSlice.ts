/**
 * The volumes of the client's own sounds ("generic"), furni, Trax and wired samples, as the sound
 * settings window shows them and `AccountPreferencesEventMessage` delivers them.
 *
 * Held as 0..1; `soundSettingsCommands` sends them as int percentages. `bridgeSoundManager` hands
 * every change to the sound manager (`src/sound`), so a slider dragged in the window is heard at
 * once.
 *
 * Not ported: Flash's video offers, the only thing that sets the `muted` flag over these volumes, so
 * it has no store field.
 */
import { StateCreator } from 'zustand';

/** Flash's volumes are 0..1; the wire carries whole percentages. */
export const SOUND_VOLUME_SCALE = 100;

type State = {
    /** The client's own sounds, 0..1. */
    uiVolume: number;
    furniVolume: number;
    traxVolume: number;
    wiredVolume: number;
};

type Actions = {
    /** Each already scaled to 0..1 by the caller. Without a wired volume the one kept stays. */
    setSoundVolumes: (uiVolume: number, furniVolume: number, traxVolume: number, wiredVolume?: number) => void;
};

export const UserSoundSettingsSliceInitialState: State = {
    uiVolume: 1,
    furniVolume: 1,
    traxVolume: 1,
    wiredVolume: 1,
};

export type UserSoundSettingsSlice = State & Actions;

export const createUserSoundSettingsSlice: StateCreator<UserSoundSettingsSlice, [], [], State & Actions> = set => ({
    ...UserSoundSettingsSliceInitialState,
    setSoundVolumes: (uiVolume, furniVolume, traxVolume, wiredVolume) => set({ uiVolume, furniVolume, traxVolume, ...((wiredVolume !== undefined) && { wiredVolume: Math.min(1, Math.max(0, wiredVolume)) }) }),
});
