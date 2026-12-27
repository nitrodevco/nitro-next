/**
 * The song cache: every song the client has been told about (`TraxSongInfoMessage`), for the windows
 * that name songs. It lasts the whole session: no room resets it.
 */
import { ITraxSongInfoSong } from '@nitrodevco/nitro-packets';
import { createStore } from 'zustand';

type State = {
    songInfoById: Record<number, ITraxSongInfoSong>;
};

type Actions = {
    /** A song already known keeps the info it had. */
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

export const soundStore = createSoundStore();
