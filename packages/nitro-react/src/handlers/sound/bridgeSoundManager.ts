import { roomStore } from '#base/context/room';
import { userStore } from '#base/context/user';
import { bindSoundUnlock, GetSoundManager } from '#base/sound';

import { followMusicMachines } from './followMusicMachines';

/** The sample player's room while there is none. */
const NO_ROOM = -1;

/**
 * What the sound manager hears from the stores:
 * - the sound volumes;
 * - the room's jukeboxes and sound machines (`followMusicMachines`);
 * - the room changing, which lets go of every sound block's sample and stops the samples wired
 *   played;
 * - the page's first press or key, which lets the browser start the audio.
 *
 * The teardown lets go of the room's playlist controllers and samples; the song cache stays.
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

    // The room store may be cleared after this bridge has stopped listening, so the machine's music
    // and the blocks' samples are let go here.
    return () => {
        unsubscribeUser();
        unsubscribeRoom();
        unbindUnlock();
        soundManager.musicController.disposeRoomPlaylists();
        soundManager.furniSamplePlaybackManager.reset();
        soundManager.wiredSamplePlayer.setRoom(NO_ROOM);
    };
};
