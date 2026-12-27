import { JukeboxPlayListFullMessage, NowPlayingMessage, PlayListMessage, PlayListSongAddedMessage, TraxSongInfoMessage, WiredPlaySampleMessage } from '@nitrodevco/nitro-packets';

import { WebSocketConnection } from '#base/context/communication';
import { soundStore } from '#base/context/sound';
import { systemStore } from '#base/context/system';
import { GetSoundManager } from '#base/sound';

import { on, subscribeAll } from '../packetSubscriptions';

/**
 * The sound manager's packets, for the music controller and its jukebox and sound machine playlist
 * controllers. Each goes to its controller only while the room has that kind of machine, as in
 * Flash.
 *
 * The controller asks for song info through this connection, so the sound manager holds the socket
 * while these handlers are registered. The jukebox editor reads the same packets from the room store
 * (`registerRoomJukeboxHandlers`).
 */
export const registerSoundManagerHandlers = ({ send, subscribe }: WebSocketConnection) => {
    const soundManager = GetSoundManager();
    const { musicController } = soundManager;

    soundManager.setConnection(send);

    const unsubscribe = subscribeAll(subscribe, [
        // The windows that name songs read them from the store; the controller keeps its own entries for playing.
        on(TraxSongInfoMessage, (data) => {
            musicController.onSongInfo(data.songs);
            soundStore.getState().addSongInfo(data.songs);
        }),

        on(NowPlayingMessage, data => musicController.jukeboxPlayList?.onNowPlaying(data)),

        on(JukeboxPlayListFullMessage, () => {
            if (!musicController.jukeboxPlayList) return;

            const { showAlert, getLocalizationValue } = systemStore.getState();

            showAlert(getLocalizationValue('playlist.editor.alert.playlist.full.title'), getLocalizationValue('playlist.editor.alert.playlist.full'));
        }),

        on(PlayListMessage, data => musicController.soundMachinePlayList?.onPlayList(data)),
        on(WiredPlaySampleMessage, data => soundManager.wiredSamplePlayer.playSample(data.sampleId, data.roomId)),
        on(PlayListSongAddedMessage, data => musicController.soundMachinePlayList?.onPlayListSongAdded(data.entry)),
    ]);

    return () => {
        unsubscribe();
        soundManager.setConnection(undefined);
    };
};
