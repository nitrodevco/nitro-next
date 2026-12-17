import { HabboSoundBase } from '../HabboSoundBase';
import { IHabboSound } from '../IHabboSound';
import { isSoundContextRunning, loadSound } from '../soundContext';
import { getSoundSampleUrl } from '../soundSampleUrl';
import { isWiredSample } from './wiredSamples';

/** The same sample started again within this many milliseconds is not replayed. */
const REPLAY_GUARD_MS = 30;
/** How many samples may sound at once; one more is dropped. */
const MAX_PLAYING = 6;
/** The room of a sample that belongs to none: the wired dialog's preview. */
const ANY_ROOM = -1;

/** What the player plays through: the page's sounds, or a test's. */
export interface WiredSampleAudio {
    load: (sampleId: number) => Promise<AudioBuffer | undefined>;
    /** Null while nothing would be heard: a sound that never starts never ends either. */
    create: (buffer: AudioBuffer) => IHabboSound | null;
}

const PAGE_AUDIO: WiredSampleAudio = {
    load: sampleId => loadSound(getSoundSampleUrl(sampleId)),
    create: buffer => (isSoundContextRunning() ? new HabboSoundBase(buffer) : null),
};

/** One sample asked for: waiting for its download, or sounding. */
interface PlayedSample {
    sampleId: number;
    roomId: number;
    /** `null` until its file is in. */
    sound: IHabboSound | null;
    startedAt: number;
}

/**
 * The samples wired plays (build 140): `WiredPlaySampleMessage`'s, which belong to the room they were
 * sent for, and the dialog's preview, which belongs to none. A sample is downloaded once and kept;
 * one asked for while it downloads waits for it. At most six sound at once, and the same one again
 * within 30 ms is dropped - a stack that plays a chord sends one packet per sample, and several
 * stacks may send the same one in a tick.
 *
 * The build sweeps the finished and the other rooms' samples every frame; here a finished sample is
 * dropped when the next one asks, and `setRoom` stops what belongs to another room.
 */
export class WiredSamplePlayer {
    private readonly _loaded = new Map<number, AudioBuffer>();
    private readonly _loading = new Set<number>();
    private _samples: PlayedSample[] = [];
    private _preview: PlayedSample | null = null;
    private _volume = 1;
    private _roomId = ANY_ROOM;

    constructor(private readonly _audio: WiredSampleAudio = PAGE_AUDIO) {}

    /** Plays a sample; `roomId` drops it unless that is the room the user is in. False when it was not taken. */
    public playSample(sampleId: number, roomId: number = ANY_ROOM): boolean {
        if (!isWiredSample(sampleId) || !this.isHere(roomId) || !this.canStart(sampleId)) return false;

        const sample: PlayedSample = { sampleId, roomId, sound: null, startedAt: 0 };
        const loaded = this._loaded.get(sampleId);

        this._samples.push(sample);

        if (loaded) this.start(sample, loaded);
        else if (!this._loading.has(sampleId)) void this.load(sampleId);

        return true;
    }

    /** The dialog's preview, which stops the one before it; with no sample (0) it only stops that. */
    public playPreview(sampleId: number): void {
        const previous = this._preview;

        previous?.sound?.stop();
        this._samples = this._samples.filter(sample => sample !== previous);
        this._preview = this.playSample(sampleId) ? (this._samples.findLast(sample => (sample.sampleId === sampleId) && (sample.roomId === ANY_ROOM)) ?? null) : null;
    }

    public updateVolume(volume: number): void {
        this._volume = volume;

        for (const { sound } of this._samples) if (sound) sound.volume = volume;
    }

    /** The room the user is in now: what belonged to the last one stops, what was still downloading for it never starts. */
    public setRoom(roomId: number): void {
        this._roomId = roomId;

        this._samples = this._samples.filter((sample) => {
            if (this.isHere(sample.roomId)) return true;

            sample.sound?.stop();

            return false;
        });
    }

    private isHere(roomId: number): boolean {
        return (roomId === ANY_ROOM) || (roomId === this._roomId);
    }

    /** What is sounding now decides; the ones still downloading are asked again when their file is in. */
    private canStart(sampleId: number): boolean {
        // `HabboSoundBase.finished` is Flash's, which answers true while it plays.
        this._samples = this._samples.filter(sample => !sample.sound || sample.sound.finished);

        const playing = this._samples.filter(sample => sample.sound);
        const now = performance.now();

        return (playing.length < MAX_PLAYING) && !playing.some(sample => (sample.sampleId === sampleId) && ((now - sample.startedAt) <= REPLAY_GUARD_MS));
    }

    private start(sample: PlayedSample, buffer: AudioBuffer): void {
        const sound = this._audio.create(buffer);

        if (!sound) {
            this._samples = this._samples.filter(x => x !== sample);

            return;
        }

        sample.sound = sound;
        sound.volume = this._volume;
        sample.startedAt = performance.now();
        sound.play();
    }

    private async load(sampleId: number): Promise<void> {
        this._loading.add(sampleId);

        const buffer = await this._audio.load(sampleId);

        this._loading.delete(sampleId);

        if (buffer) this._loaded.set(sampleId, buffer);

        for (const sample of this._samples.filter(x => (x.sampleId === sampleId) && !x.sound)) {
            if (buffer && this.canStart(sampleId)) this.start(sample, buffer);
            else this._samples = this._samples.filter(x => x !== sample);
        }
    }
}
