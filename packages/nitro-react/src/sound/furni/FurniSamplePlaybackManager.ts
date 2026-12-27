import { HabboSoundWithPitch } from '../HabboSoundWithPitch';
import { loadSound } from '../soundContext';
import { getSoundSampleUrl } from '../soundSampleUrl';

/**
 * The sound blocks' samples (`FurniSamplePlaybackManager`). A furni whose logic has a `soundSample`
 * announces it when it lands in the room, plays it on a state change, re-pitches it when moved up or
 * down and lets it go when it leaves. Each furni gets its own `HabboSoundWithPitch` at the furni
 * volume.
 *
 * As in Habbo's JavaScript client, which fixes two things in the AS3: loading is keyed by sample
 * with the objects waiting on each, so blocks of one sample share one download and decode, and a
 * decoded sample is kept, so a block placed later plays at once.
 *
 * `reset` is not in Flash: here the room's event handler is gone before the furni announce their
 * disposal, and object ids start over in the next room, where a stale sample would answer for a new
 * block.
 */
export class FurniSamplePlaybackManager {
    private _disposed = false;
    private _volume = 1;
    /** By object id, once the sample is in. */
    private _loadedSamples = new Map<number, HabboSoundWithPitch>();
    /** Object ids waiting for each sample id while it downloads. */
    private _waiting = new Map<number, number[]>();
    /** Decoded samples by sample id. */
    private _decoded = new Map<number, AudioBuffer>();
    /** The sample each object asked for. */
    private _sampleOfObject = new Map<number, number>();
    /** The pitch each object announced itself with. */
    private _pitchOfObject = new Map<number, number>();

    public get disposed(): boolean {
        return this._disposed;
    }

    public dispose(): void {
        if (this._disposed) return;

        this.reset();
        this._decoded.clear();
        this._disposed = true;
    }

    /** Lets go every furni's sound; the decoded samples are kept for the next room. */
    public reset(): void {
        for (const sound of this._loadedSamples.values()) sound.dispose();

        this._loadedSamples.clear();
        this._waiting.clear();
        this._sampleOfObject.clear();
        this._pitchOfObject.clear();
    }

    public updateVolume(volume: number): void {
        this._volume = volume;

        for (const sound of this._loadedSamples.values()) sound.volume = volume;
    }

    public onRoomObjectInitialized(objectId: number, sampleId: number, pitch: number): void {
        if (this._disposed || (sampleId === -1)) return;

        this._pitchOfObject.set(objectId, pitch);
        this.addSampleForFurni(objectId, sampleId);
    }

    public onRoomObjectDisposed(objectId: number): void {
        this.removeSampleForFurni(objectId);
    }

    /** A block whose sample is still downloading stays silent. */
    public onRoomObjectPlaySample(objectId: number): void {
        const sound = this._loadedSamples.get(objectId);

        if (!sound) return;

        sound.stop();
        sound.play();
    }

    public onRoomObjectChangeSamplePitch(objectId: number, pitch: number): void {
        this._loadedSamples.get(objectId)?.setPitch(pitch);
    }

    private addSampleForFurni(objectId: number, sampleId: number): void {
        if (this._loadedSamples.has(objectId)) return;

        this._sampleOfObject.set(objectId, sampleId);

        const decoded = this._decoded.get(sampleId);

        if (decoded) {
            this.createSound(objectId, sampleId, decoded);

            return;
        }

        const waiting = this._waiting.get(sampleId);

        if (waiting) {
            if (!waiting.includes(objectId)) waiting.push(objectId);

            return;
        }

        this._waiting.set(sampleId, [ objectId ]);
        void this.loadSample(sampleId);
    }

    private removeSampleForFurni(objectId: number): void {
        const sound = this._loadedSamples.get(objectId);
        const sampleId = this._sampleOfObject.get(objectId);

        if (sound) {
            sound.dispose();
            this._loadedSamples.delete(objectId);
        }

        if (sampleId !== undefined) {
            const waiting = this._waiting.get(sampleId);
            const index = waiting?.indexOf(objectId) ?? -1;

            if (waiting && (index >= 0)) waiting.splice(index, 1);
        }

        this._sampleOfObject.delete(objectId);
        this._pitchOfObject.delete(objectId);
    }

    private async loadSample(sampleId: number): Promise<void> {
        const buffer = await loadSound(getSoundSampleUrl(sampleId));

        if (this._disposed) return;

        const waiting = this._waiting.get(sampleId) ?? [];

        this._waiting.delete(sampleId);

        if (!buffer) return;

        this._decoded.set(sampleId, buffer);

        for (const objectId of waiting) this.createSound(objectId, sampleId, buffer);
    }

    private createSound(objectId: number, sampleId: number, buffer: AudioBuffer): void {
        if ((this._sampleOfObject.get(objectId) !== sampleId) || this._loadedSamples.has(objectId)) return;

        const sound = new HabboSoundWithPitch(buffer, this._pitchOfObject.get(objectId) ?? 1);

        sound.volume = this._volume;

        this._loadedSamples.set(objectId, sound);
    }
}
