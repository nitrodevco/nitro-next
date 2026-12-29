/**
 * The song preview (`PRIORITY_SONG_PLAY`) as the windows see it: which song is previewed is told as
 * it is asked for, stopped, replaced and played out, and the room's jukebox resumes after it.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { HabboMusicPrioritiesEnum } from '../../src/sound/HabboMusicPrioritiesEnum';
import type { HabboSoundManager } from '../../src/sound/HabboSoundManager';
import { HabboMusicController } from '../../src/sound/music/HabboMusicController';

const { PRIORITY_ROOM_PLAYLIST, PRIORITY_SONG_PLAY } = HabboMusicPrioritiesEnum;
const ROOM_SONG = 1;
const DISK_SONG = 2;
const OTHER_DISK_SONG = 3;

const createMusic = () => {
    let previewed: number | undefined;
    const played: number[] = [];

    const soundManager = {
        traxVolume: 1,
        notifyPlayedSong: () => {},
        onSongPreviewChanged: (songId: number | undefined) => {
            previewed = songId;
        },
        loadTraxSong: (songId: number) => ({
            ready: true,
            play: () => !!played.push(songId),
            stop: () => controller.onSongFinishedPlaying(songId),
            dispose: () => {},
        }),
    } as unknown as HabboSoundManager;
    const controller: HabboMusicController = new HabboMusicController(soundManager);

    controller.onSongInfo([ ROOM_SONG, DISK_SONG, OTHER_DISK_SONG ].map(id => ({ id, code: '', songName: '', data: '', length: 60000, creator: '' })));
    controller.playSong(ROOM_SONG, PRIORITY_ROOM_PLAYLIST);

    return { controller, played, previewed: () => previewed };
};

void test('a preview is told from its start to its stop, and the room\'s song resumes', () => {
    const { controller, played, previewed } = createMusic();

    assert.equal(previewed(), undefined);

    controller.playSong(DISK_SONG, PRIORITY_SONG_PLAY);
    assert.equal(previewed(), DISK_SONG);

    controller.stop(PRIORITY_SONG_PLAY);
    assert.equal(previewed(), undefined);
    assert.deepEqual(played, [ ROOM_SONG, DISK_SONG, ROOM_SONG ]);

    controller.dispose();
});

void test('a preview that plays out is over', () => {
    const { controller, previewed } = createMusic();

    controller.playSong(DISK_SONG, PRIORITY_SONG_PLAY);
    controller.onSongFinishedPlaying(DISK_SONG);
    assert.equal(previewed(), undefined);

    controller.dispose();
});

void test('another preview takes the first one\'s place', () => {
    const { controller, played, previewed } = createMusic();

    controller.playSong(DISK_SONG, PRIORITY_SONG_PLAY);
    controller.playSong(OTHER_DISK_SONG, PRIORITY_SONG_PLAY);
    assert.equal(previewed(), OTHER_DISK_SONG);
    assert.deepEqual(played, [ ROOM_SONG, DISK_SONG, OTHER_DISK_SONG ]);

    controller.dispose();
});
