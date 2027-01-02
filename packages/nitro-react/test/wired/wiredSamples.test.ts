/** Wired samples: which numbers a set has, and what its player starts, drops and stops. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { IHabboSound } from '../../src/sound/IHabboSound';
import { WiredSamplePlayer } from '../../src/sound/wired/WiredSamplePlayer';
import { getWiredSampleId, isWiredSample, WIRED_SAMPLE_SETS } from '../../src/sound/wired/wiredSamples';

const settle = () => new Promise(resolve => setTimeout(resolve, 0));

/** A player over sounds that play until `end` is called. */
const makePlayer = () => {
    const started: { id: number; volume: number; stopped: boolean; end: () => void }[] = [];
    const loads: number[] = [];
    const player = new WiredSamplePlayer({
        load: (sampleId) => {
            loads.push(sampleId);

            return Promise.resolve({ sampleId } as unknown as AudioBuffer);
        },
        create: (buffer) => {
            let playing = true;
            const end = () => void (playing = false);
            const entry = { id: (buffer as unknown as { sampleId: number }).sampleId, volume: 0, stopped: false, end };

            started.push(entry);

            const stop = () => (entry.stopped = true);

            return {
                play: () => true,
                stop,
                dispose: stop,
                get finished() { return playing; },
                set volume(volume: number) { entry.volume = volume; },
            } as unknown as IHabboSound;
        },
    });

    return { player, started, loads };
};

void test('the sets number their nine samples one after another, the later two from their own first', () => {
    assert.deepEqual(WIRED_SAMPLE_SETS.slice(0, 3), [ 80, 81, 1 ]);
    assert.equal(WIRED_SAMPLE_SETS.length, 74);
    assert.equal(getWiredSampleId(1, 1), 1);
    assert.equal(getWiredSampleId(72, 9), 648);
    assert.equal(getWiredSampleId(80, 1), 737);
    assert.equal(getWiredSampleId(81, 9), 754);
    assert.equal(getWiredSampleId(73, 1), 0);
    assert.equal(getWiredSampleId(1, 10), 0);
});

void test('only a sample of a set is played', () => {
    for (const id of [ 1, 648, 737, 754 ]) assert.equal(isWiredSample(id), true, `${id}`);
    for (const id of [ 0, 649, 736, 755, -1 ]) assert.equal(isWiredSample(id), false, `${id}`);
});

void test('a sample is downloaded once, and not replayed within 30 ms of its start', async (t) => {
    const { player, started, loads } = makePlayer();
    let now = 1000;

    t.mock.method(performance, 'now', () => now);

    assert.equal(player.playSample(5), true);
    await settle();

    now += 30;
    assert.equal(player.playSample(5), false);
    assert.equal(player.playSample(6), true);
    await settle();

    now += 1;
    assert.equal(player.playSample(5), true);

    assert.deepEqual(loads, [ 5, 6 ]);
    assert.deepEqual(started.map(x => x.id), [ 5, 6, 5 ]);
});

void test('six samples sound at once; a finished one makes room', async () => {
    const { player, started } = makePlayer();

    for (let id = 1; id <= 6; id++) player.playSample(id);
    await settle();

    assert.equal(player.playSample(7), false);

    started[0].end();

    assert.equal(player.playSample(7), true);
    await settle();
    assert.equal(started.length, 7);
});

void test('a room\'s samples belong to it: another room\'s is dropped, and leaving stops them', async () => {
    const { player, started } = makePlayer();

    player.setRoom(10);

    assert.equal(player.playSample(1, 11), false);
    assert.equal(player.playSample(1, 10), true);
    assert.equal(player.playSample(2), true);
    await settle();

    // Still downloading as the room changes: it never starts.
    player.playSample(3, 10);
    player.setRoom(11);
    await settle();

    assert.deepEqual(started.map(x => [ x.id, x.stopped ]), [ [ 1, true ], [ 2, false ] ]);
});

void test('the wired volume reaches what is sounding and what starts next', async () => {
    const { player, started } = makePlayer();

    player.updateVolume(0.5);
    player.playSample(1);
    await settle();
    assert.equal(started[0].volume, 0.5);

    player.updateVolume(0.25);
    assert.equal(started[0].volume, 0.25);
});
