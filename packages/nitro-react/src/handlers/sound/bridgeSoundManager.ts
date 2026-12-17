import { roomStore } from '#base/context/room';
import { userStore } from '#base/context/user';
import { bindSoundUnlock, GetSoundManager } from '#base/sound';

import { followMusicMachines } from './followMusicMachines';

/** The sample player's room while there is none. */
const NO_ROOM = -1;

/**
 * What the sound manager hears from the stores, where Flash's heard it from the room engine's
 * events and its own message listeners:
 *
 * - the volumes of `UserSoundSettingsSlice` - `HabboSoundManagerFlash10.onSoundSettingsEvent`
 *   and the sound settings window's `previewVolume` both end in `updateVolumeSetting`;
 * - the room's jukeboxes and sound machines (`RoomSoundSlice.musicMachines`, which the furniture
 *   action handler keeps from the machines' `RoomEngineSoundMachineEvent`s): a machine announcing
 *   itself is `HabboMusicController.onJukeboxInit` / `onSoundMachineInit`, its going away
 *   `onJukeboxDispose` / `onSoundMachineDispose`, and a sound machine switched on or off is
 *   `SoundMachinePlayListController.onSoundMachinePlayEvent` / `onSoundMachineStopEvent`
 *   (`followMusicMachines`);
 * - the room changing, which lets go of every sound block's sample (`FurniSamplePlaybackManager.reset`)
 *   and stops the samples wired played in it (`WiredSamplePlayer.setRoom`);
 * - the page's first press or key, which lets the browser start the audio (`bindSoundUnlock`).
 *
 * Its teardown stands for `HabboSoundManagerFlash10.dispose`, as far as the connection's end reaches:
 * the room's playlist controllers and every sound block's sample go; the song cache stays.
 */
export const bridgeSoundManager = () => {
    const soundManager = GetSoundManager();
    const applyVolumes = () => {
        const { uiVolume, furniVolume, traxVolume, wiredVolume } = userStore.getState();

        soundManager.updateVolumeSetting(uiVolume, furniVolume, traxVolume, wiredVolume);
    };

    applyVolumes();
    soundManager.wiredSamplePlayer.setRoom(roomStore.getState().room?.roomId ?? NO_ROOM);

    const unbindUnlock = bindSoundUnlock();

    const unsubscribeUser = userStore.subscribe((state, previous) => {
        if ((state.uiVolume === previous.uiVolume) && (state.furniVolume === previous.furniVolume) && (state.traxVolume === previous.traxVolume) && (state.wiredVolume === previous.wiredVolume)) return;

        applyVolumes();
    });

    const unsubscribeRoom = roomStore.subscribe((state, previous) => {
        if (state.room !== previous.room) {
            soundManager.furniSamplePlaybackManager.reset();
            soundManager.wiredSamplePlayer.setRoom(state.room?.roomId ?? NO_ROOM);
        }

        if (state.musicMachines !== previous.musicMachines) followMusicMachines(soundManager.musicController, state.musicMachines, previous.musicMachines);
    });

    // The connection going away takes the room with it, but the room store may be cleared after this
    // bridge has stopped listening: the machine's music and the blocks' samples are let go here.
    return () => {
        unsubscribeUser();
        unsubscribeRoom();
        unbindUnlock();
        soundManager.musicController.disposeRoomPlaylists();
        soundManager.furniSamplePlaybackManager.reset();
        soundManager.wiredSamplePlayer.setRoom(NO_ROOM);
    };
};
