/**
 * The sound manager's song cache - Flash's `HabboMusicController.getSongInfo`, every song the client
 * has been told about (`TraxSongInfoMessage`), for the windows that name songs: the furni infostand,
 * the jukebox's playlist editor, the catalogue's song disk page, and a song disk in the inventory or
 * a trade. Like the music controller's own cache it lasts the whole session: no room resets it.
 */
import { ITraxSongInfoSong } from '@nitrodevco/nitro-packets';
import { createStore } from 'zustand';

type State = {
    songInfoById: Record<number, ITraxSongInfoSong>;
};

type Actions = {
    /** `onSongInfoMessage`: a song already known keeps the info it had. */
    addSongInfo: (songs: ITraxSongInfoSong[]) => void;
};

export type SoundStore = State & Actions;

export const createSoundStore = () => createStore<SoundStore>()(set => ({
    songInfoById: {},
    addSongInfo: songs => set((state) => {
        const added = songs.filter(song => !state.songInfoById[song.id]);

        if (!added.length) return state;

        return { songInfoById: { ...state.songInfoById, ...Object.fromEntries(added.map(song => [ song.id, song ])) } };
    }),
}));

/** The one song cache, for the whole session. */
export const soundStore = createSoundStore();
