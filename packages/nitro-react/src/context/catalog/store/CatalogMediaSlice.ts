/**
 * An official song's code (a disk's non-numeric extra parameter) against the song id it stands for,
 * for the song disk page. Widgets register no packet listeners, so `registerCatalogMediaHandlers`
 * writes every answer here. A code always stands for the same song, so `resetCatalog` leaves the
 * table alone.
 */
import { StateCreator } from 'zustand';

type State = {
    officialSongIds: Readonly<Record<string, number>>;
};

type Actions = {
    setOfficialSongId: (officialSongId: string, songId: number) => void;
};

export const CatalogMediaSliceInitialState: State = {
    officialSongIds: {},
};

export type CatalogMediaSlice = State & Actions;

export const createCatalogMediaSlice: StateCreator<CatalogMediaSlice, [], [], CatalogMediaSlice> = set => ({
    ...CatalogMediaSliceInitialState,
    setOfficialSongId: (officialSongId, songId) => set(x => ({ officialSongIds: { ...x.officialSongIds, [officialSongId]: songId } })),
});
