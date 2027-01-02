/**
 * What the client's windows ask of the sound manager: the catalogue's song disk preview, the
 * jukebox editor's, and the name of a song the session does not know yet. A preview plays over the
 * room's jukebox or sound machine, which resumes when it ends.
 */
import { GetSoundManager, HabboMusicPrioritiesEnum } from '#base/sound';

/** The preview is 40 seconds from 15 in, fading in over half a second and out over two. */
const PREVIEW_START_SECONDS = 15;
const PREVIEW_LENGTH_SECONDS = 40;
const PREVIEW_FADE_IN_SECONDS = 0.5;
const PREVIEW_FADE_OUT_SECONDS = 2;

/** The song at `priority` stops dead instead of fading under the preview. */
const forceNoFadeOutOnPlayingSong = (priority: number) => {
    const { musicController } = GetSoundManager();
    const songId = musicController.getSongIdPlayingAtPriority(priority);

    if (songId === -1) return;

    const sound = musicController.getSongInfo(songId)?.soundObject;

    if (sound) sound.fadeOutSeconds = 0;
};

export const playSongDiskPreview = (songId: number) => {
    forceNoFadeOutOnPlayingSong(HabboMusicPrioritiesEnum.PRIORITY_ROOM_PLAYLIST);
    forceNoFadeOutOnPlayingSong(HabboMusicPrioritiesEnum.PRIORITY_PURCHASE_PREVIEW);

    GetSoundManager().musicController.playSong(songId, HabboMusicPrioritiesEnum.PRIORITY_PURCHASE_PREVIEW, PREVIEW_START_SECONDS, PREVIEW_LENGTH_SECONDS, PREVIEW_FADE_IN_SECONDS, PREVIEW_FADE_OUT_SECONDS);
};

/**
 * The song's name, creator and length, without the samples that playing it would load. The id is
 * queued once per session and the queue sent once a second; the answer lands in
 * `soundStore.songInfoById`.
 */
export const requestSongInfoWithoutSamples = (songId: number) => GetSoundManager().musicController.requestSongInfoWithoutSamples(songId);

/** For the page closing or going away. */
export const stopSongDiskPreview = () => GetSoundManager().musicController.stop(HabboMusicPrioritiesEnum.PRIORITY_PURCHASE_PREVIEW);

/** The whole song, for you alone; `soundStore.previewSongId` says which while it lasts. */
export const playSongPreview = (songId: number) => GetSoundManager().musicController.playSong(songId, HabboMusicPrioritiesEnum.PRIORITY_SONG_PLAY, 0, 0, 0, 0);

export const stopSongPreview = () => GetSoundManager().musicController.stop(HabboMusicPrioritiesEnum.PRIORITY_SONG_PLAY);
