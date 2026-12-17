import type { RoomMusicMachine } from '#base/context/room';
import type { HabboMusicController } from '#base/sound';

/**
 * The room's machines as the music controller hears of them, one `RoomEngineSoundMachineEvent` each:
 * those gone first, as a room left is gone before the next one's furni arrive.
 */
export const followMusicMachines = (musicController: HabboMusicController, machines: readonly RoomMusicMachine[], previous: readonly RoomMusicMachine[]) => {
    const isIn = (list: readonly RoomMusicMachine[], { objectId, kind }: RoomMusicMachine) => list.some(machine => (machine.objectId === objectId) && (machine.kind === kind));

    for (const machine of previous) {
        if (isIn(machines, machine)) continue;

        if (machine.kind === 'jukebox') musicController.onJukeboxDispose(machine.objectId);
        else musicController.onSoundMachineDispose(machine.objectId);
    }

    for (const machine of machines) {
        if (!isIn(previous, machine)) {
            if (machine.kind === 'jukebox') musicController.onJukeboxInit(machine.objectId);
            else musicController.onSoundMachineInit(machine.objectId);
        }

        // A jukebox switched on or off reaches no controller: the server says what it plays.
        if (machine.kind !== 'sound_machine') continue;

        const wasPlaying = previous.some(was => (was.objectId === machine.objectId) && was.playing);

        if (machine.playing === wasPlaying) continue;

        if (machine.playing) musicController.soundMachinePlayList?.onSoundMachinePlay(machine.objectId);
        else musicController.soundMachinePlayList?.onSoundMachineStop(machine.objectId);
    }
};
