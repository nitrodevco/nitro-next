import { StateCreator } from 'zustand';

/**
 * The room's music: the jukeboxes and sound machines standing in it, which the sound manager's
 * playlist controllers follow (`bridgeSoundManager`), and what the jukebox is playing, which its
 * infostand reads. The song names it shows are the session's (`soundStore`).
 */
export type RoomMusicMachineKind = 'jukebox' | 'sound_machine';

/** A machine that announced itself (`SOUND_MACHINE_INIT`, `JUKEBOX_INIT`) and whether it is switched on. */
export interface RoomMusicMachine {
    objectId: number;
    kind: RoomMusicMachineKind;
    playing: boolean;
}

type State = {
    /** -1 while nothing plays. */
    nowPlayingSongId: number;
    /** In the order they announced themselves. */
    musicMachines: RoomMusicMachine[];
};

type Actions = {
    setNowPlayingSongId: (songId: number) => void;
    /** Switched off until told otherwise; a machine already there is left as it is. */
    addMusicMachine: (objectId: number, kind: RoomMusicMachineKind) => void;
    setMusicMachinePlaying: (objectId: number, playing: boolean) => void;
    /** The last jukebox takes its song with it. */
    removeMusicMachine: (objectId: number) => void;
};

export const RoomSoundSliceInitialState: State = {
    nowPlayingSongId: -1,
    musicMachines: [],
};

export type RoomSoundSlice = State & Actions;

export const createRoomSoundSlice: StateCreator<RoomSoundSlice, [], [], RoomSoundSlice> = set => ({
    ...RoomSoundSliceInitialState,
    setNowPlayingSongId: nowPlayingSongId => set({ nowPlayingSongId }),
    addMusicMachine: (objectId, kind) => set(x => (x.musicMachines.some(machine => machine.objectId === objectId) ? x : { musicMachines: [ ...x.musicMachines, { objectId, kind, playing: false } ] })),
    setMusicMachinePlaying: (objectId, playing) => set((x) => {
        if (!x.musicMachines.some(machine => (machine.objectId === objectId) && (machine.playing !== playing))) return x;

        return { musicMachines: x.musicMachines.map(machine => ((machine.objectId === objectId) ? { ...machine, playing } : machine)) };
    }),
    removeMusicMachine: objectId => set((x) => {
        const removed = x.musicMachines.find(machine => machine.objectId === objectId);

        if (!removed) return x;

        const musicMachines = x.musicMachines.filter(machine => machine !== removed);
        const wasLastJukebox = (removed.kind === 'jukebox') && !musicMachines.some(machine => machine.kind === 'jukebox');

        return { musicMachines, ...(wasLastJukebox && { nowPlayingSongId: -1 }) };
    }),
});
