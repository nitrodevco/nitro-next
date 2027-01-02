/**
 * The song cache: every song the client has been told about (`TraxSongInfoMessage`), for the windows
 * that name songs. It lasts the whole session: no room resets it. Also the song being previewed.
 */
import { ITraxSongInfoSong } from '@nitrodevco/nitro-packets';
import { createStore } from 'zustand';

type State = {
    songInfoById: Record<number, ITraxSongInfoSong>;
    /** The song `playSongPreview` plays, until it ends or is stopped. */
    previewSongId: number | undefined;
};

type Actions = {
    /** A song already known keeps the info it had. */
    addSongInfo: (songs: ITraxSongInfoSong[]) => void;
    setPreviewSongId: (songId: number | undefined) => void;
};

export type SoundStore = State & Actions;

export const createSoundStore = () => createStore<SoundStore>()(set => ({
    songInfoById: {},
    previewSongId: undefined,
    addSongInfo: songs => set((state) => {
        const added = songs.filter(song => !state.songInfoById[song.id]);

        if (!added.length) return state;

        return { songInfoById: { ...state.songInfoById, ...Object.fromEntries(added.map(song => [ song.id, song ])) } };
    }),
    setPreviewSongId: songId => set({ previewSongId: songId }),
}));

export const soundStore = createSoundStore();
