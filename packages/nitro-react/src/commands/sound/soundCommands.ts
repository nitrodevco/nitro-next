/**
 * What the client's windows ask of the sound manager - the catalogue's song disk preview,
 * `SongDiskProductViewCatalogWidget.onClickPlay` and its `closed` / `dispose`, and the name of a
 * song the session does not know yet. The preview plays at `PRIORITY_PURCHASE_PREVIEW`, over the
 * room's jukebox or sound machine, which resumes when it ends.
 */
import { GetSoundManager, HabboMusicPrioritiesEnum } from '#base/sound';

/** `SongDiskProductViewCatalogWidget.onClickPlay`: 40 seconds from 15 in, half a second in, two out. */
const PREVIEW_START_SECONDS = 15;
const PREVIEW_LENGTH_SECONDS = 40;
const PREVIEW_FADE_IN_SECONDS = 0.5;
const PREVIEW_FADE_OUT_SECONDS = 2;

/** `forceNoFadeoutOnPlayingSong`: the song at `priority` stops dead instead of fading under the preview. */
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
 * `HabboMusicController.requestSongInfoWithoutSamples`: the song's name, creator and length, without
 * the samples playing it would load. The controller queues the id, once per session, and sends the
 * queue once a second; the answer lands in `soundStore.songInfoById`.
 */
export const requestSongInfoWithoutSamples = (songId: number) => GetSoundManager().musicController.requestSongInfoWithoutSamples(songId);

/** The page closing or going away: `musicController.stop(3)`. */
export const stopSongDiskPreview = () => GetSoundManager().musicController.stop(HabboMusicPrioritiesEnum.PRIORITY_PURCHASE_PREVIEW);
