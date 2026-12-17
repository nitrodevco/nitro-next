/**
 * Build 137's room music (`HabboMusicController`, `SoundMachinePlayListController`,
 * `JukeboxPlayListController`): the jukeboxes and the sound machines each have their own
 * controller, one sound machine plays at a time - the last one switched on - and a list that names
 * another machine is not read.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { GetSoundMachinePlayListComposer, IPlayListData } from '@nitrodevco/nitro-packets';

import { createRoomStore } from '../src/context/room/store/RoomStore';
import { followMusicMachines } from '../src/handlers/sound/followMusicMachines';
import type { HabboSoundManager } from '../src/sound/HabboSoundManager';
import { HabboMusicController } from '../src/sound/music/HabboMusicController';

const song = (id: number): IPlayListData => ({ id, length: 60000, songName: `song ${id}`, creator: 'someone' });

/** A room's machines in a store of their own and a music controller following them, as `bridgeSoundManager` has it. */
const createRoomMusic = () => {
    const sent: object[] = [];
    const played: number[] = [];
    let stops = 0;

    const soundManager = { send: (composer: object) => !!sent.push(composer) } as unknown as HabboSoundManager;
    const controller = new HabboMusicController(soundManager);

    controller.playSong = songId => !!played.push(songId);
    controller.stop = () => void stops++;

    const store = createRoomStore();

    store.subscribe((state, previous) => followMusicMachines(controller, state.musicMachines, previous.musicMachines));

    return {
        controller,
        played,
        machines: store.getState(),
        reset: () => store.setState({ musicMachines: [] }),
        nowPlayingSongId: () => store.getState().nowPlayingSongId,
        listRequests: () => sent.filter(composer => composer instanceof GetSoundMachinePlayListComposer).length,
        stops: () => stops,
        end: () => controller.dispose(),
    };
};

void test('a sound machine switched on asks for its list and plays it from where the room is in it', () => {
    const music = createRoomMusic();

    music.machines.addMusicMachine(10, 'sound_machine');
    assert.equal(music.listRequests(), 0);

    music.machines.setMusicMachinePlaying(10, true);
    assert.equal(music.listRequests(), 1);

    music.controller.soundMachinePlayList?.onPlayList({ synchronizationCount: 70000, playList: [ song(1), song(2) ], furniId: 10 });
    assert.deepEqual(music.played, [ 2 ]);

    music.end();
});

void test('a list that names another machine is not read, and one that names none is the playing machine\'s', () => {
    const music = createRoomMusic();

    music.machines.addMusicMachine(10, 'sound_machine');
    music.machines.addMusicMachine(11, 'sound_machine');
    music.machines.setMusicMachinePlaying(10, true);

    const playList = music.controller.soundMachinePlayList;

    playList?.onPlayList({ synchronizationCount: 0, playList: [ song(7) ], furniId: 11 });
    assert.deepEqual(music.played, []);

    playList?.onPlayList({ synchronizationCount: 0, playList: [ song(3) ], furniId: -1 });
    assert.deepEqual(music.played, [ 3 ]);

    music.end();
});

void test('a second machine switched on takes over, and the first one switched off afterwards stops nothing', () => {
    const music = createRoomMusic();

    music.machines.addMusicMachine(10, 'sound_machine');
    music.machines.addMusicMachine(11, 'sound_machine');
    music.machines.setMusicMachinePlaying(10, true);
    music.controller.soundMachinePlayList?.onPlayList({ synchronizationCount: 0, playList: [ song(1) ], furniId: 10 });

    music.machines.setMusicMachinePlaying(11, true);
    assert.equal(music.stops(), 1);
    assert.equal(music.listRequests(), 2);

    // The first machine's list arriving late is not the second's.
    music.controller.soundMachinePlayList?.onPlayList({ synchronizationCount: 0, playList: [ song(1) ], furniId: 10 });
    music.controller.soundMachinePlayList?.onPlayList({ synchronizationCount: 0, playList: [ song(5) ], furniId: 11 });
    assert.deepEqual(music.played, [ 1, 5 ]);

    music.machines.setMusicMachinePlaying(10, false);
    music.machines.removeMusicMachine(10);
    assert.equal(music.stops(), 1);
    assert.ok(music.controller.soundMachinePlayList, 'the other machine keeps the controller');

    music.machines.setMusicMachinePlaying(11, false);
    assert.equal(music.stops(), 2);

    music.end();
});

void test('the playing machine picked up stops the music, and the last one takes the controller with it', () => {
    const music = createRoomMusic();

    music.machines.addMusicMachine(10, 'sound_machine');
    music.machines.addMusicMachine(11, 'sound_machine');
    music.machines.setMusicMachinePlaying(11, true);

    music.machines.removeMusicMachine(11);
    assert.equal(music.stops(), 1);
    assert.ok(music.controller.soundMachinePlayList);

    music.machines.removeMusicMachine(10);
    assert.equal(music.stops(), 1);
    assert.equal(music.controller.soundMachinePlayList, null);

    music.end();
});

void test('a jukebox and a sound machine in one room keep their own controllers', () => {
    const music = createRoomMusic();

    music.machines.addMusicMachine(10, 'sound_machine');
    music.machines.setMusicMachinePlaying(10, true);
    music.machines.addMusicMachine(20, 'jukebox');

    assert.ok(music.controller.soundMachinePlayList);
    assert.ok(music.controller.jukeboxPlayList);

    // A jukebox that plays nothing, before and as it goes, leaves the sound machine's song alone.
    music.controller.jukeboxPlayList?.onNowPlaying({ currentSongId: -1, currentPosition: -1, nextSongId: -1, nextPosition: -1, syncCount: -1 });
    music.machines.setMusicMachinePlaying(20, true);
    music.machines.removeMusicMachine(20);
    assert.equal(music.stops(), 0);
    assert.equal(music.controller.jukeboxPlayList, null);

    music.end();
});

void test('a jukebox that plays stops its song when it is told of none, and when it goes', () => {
    const music = createRoomMusic();
    const nowPlaying = (currentSongId: number) => music.controller.jukeboxPlayList?.onNowPlaying({ currentSongId, currentPosition: 0, nextSongId: -1, nextPosition: -1, syncCount: 0 });

    music.machines.addMusicMachine(20, 'jukebox');
    nowPlaying(4);
    assert.deepEqual(music.played, [ 4 ]);

    nowPlaying(-1);
    assert.equal(music.stops(), 1);

    nowPlaying(4);
    music.machines.setNowPlayingSongId(4);
    music.machines.removeMusicMachine(20);
    assert.equal(music.stops(), 2);
    assert.equal(music.nowPlayingSongId(), -1);

    music.end();
});

void test('the room left lets go of every machine', () => {
    const music = createRoomMusic();

    music.machines.addMusicMachine(10, 'sound_machine');
    music.machines.addMusicMachine(11, 'sound_machine');
    music.machines.addMusicMachine(20, 'jukebox');
    music.machines.setMusicMachinePlaying(11, true);

    music.reset();
    assert.equal(music.stops(), 1);
    assert.equal(music.controller.soundMachinePlayList, null);
    assert.equal(music.controller.jukeboxPlayList, null);

    music.end();
});
