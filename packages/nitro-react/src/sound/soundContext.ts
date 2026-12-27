/**
 * The one Web Audio context every sound of the client plays through.
 *
 * It runs at 44.1 kHz because Flash did: `TraxSequencer` counts its bars in 44.1 kHz frames, and
 * `decodeAudioData` resamples to the context's rate, so a sample has the same length in frames that
 * Flash measured it by.
 *
 * A browser keeps a context suspended until the page has been interacted with, so it is made lazily
 * and resumed on the first press or key (`bindSoundUnlock`). A one-shot sound asked for before that
 * is dropped rather than queued to burst out on the first click.
 */
import { NitroLogger } from '@nitrodevco/nitro-api';

/** Flash's mixing rate, in frames per second. */
export const SOUND_SAMPLE_RATE = 44100;

const UNLOCK_EVENTS = [ 'pointerdown', 'keydown', 'touchend' ] as const;

let context: AudioContext | undefined;
let unlockBound = false;

/** The shared context, made on first use; `undefined` where the browser has no Web Audio. */
export const getSoundContext = (): AudioContext | undefined => {
    if (context) return context;

    if (typeof AudioContext === 'undefined') return undefined;

    try {
        context = new AudioContext({ sampleRate: SOUND_SAMPLE_RATE });
    } catch {
        // A browser that will not run at 44.1 kHz still plays; the trax bars are then resampled by the source node.
        context = new AudioContext();
    }

    return context;
};

/** Whether a sound started now is heard now - false until the page has been interacted with. */
export const isSoundContextRunning = (): boolean => context?.state === 'running';

const unlock = () => {
    const audio = getSoundContext();

    if (!audio) return;

    if (audio.state === 'suspended') void audio.resume().catch(() => undefined);
};

/**
 * Resumes the context on the page's first press or key. Returns the listeners' removal, so it can
 * be bound for as long as the sound manager is.
 */
export const bindSoundUnlock = (): (() => void) => {
    if (unlockBound || (typeof window === 'undefined')) return () => undefined;

    unlockBound = true;

    for (const type of UNLOCK_EVENTS) window.addEventListener(type, unlock, { capture: true });

    return () => {
        for (const type of UNLOCK_EVENTS) window.removeEventListener(type, unlock, { capture: true });

        unlockBound = false;
    };
};

/** An encoded file's frames at the context's rate. */
export const decodeSound = async (bytes: ArrayBuffer): Promise<AudioBuffer | undefined> => {
    const audio = getSoundContext();

    if (!audio) return undefined;

    try {
        // `decodeAudioData` detaches what it is given, and a bundle's bytes are kept for the next caller.
        return await audio.decodeAudioData(bytes.slice(0));
    } catch (err) {
        NitroLogger.error('Could not decode a sound', err);

        return undefined;
    }
};

/** Fetches and decodes; `undefined` on any failure. */
export const loadSound = async (url: string): Promise<AudioBuffer | undefined> => {
    try {
        const response = await fetch(url);

        if (!response.ok) {
            NitroLogger.error(`Error loading sound ${url}: ${response.status}`);

            return undefined;
        }

        return await decodeSound(await response.arrayBuffer());
    } catch (err) {
        NitroLogger.error(`Error loading sound ${url}`, err);

        return undefined;
    }
};
