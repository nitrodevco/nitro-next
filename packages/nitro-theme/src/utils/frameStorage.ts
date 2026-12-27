/**
 * Where and how big each frame was left, kept by frame `id` in `localStorage`, so a window reopens
 * as arranged. Unavailable or full storage only means nothing is remembered.
 */

/** A frame's drag offset from where its layout puts it. */
export type FramePositionOffset = { dx: number; dy: number };

/** The size a frame's scaler gave it. */
export type FrameSize = { width: number; height: number };

const POSITION_KEY_PREFIX = 'nitro:frame-position:';
const SIZE_KEY_PREFIX = 'nitro:frame-size:';

/** `undefined` when there are none or storage is unavailable. */
const readStored = <K extends string>(key: string, fields: readonly [ K, K ]): Record<K, number> | undefined => {
    if (typeof window === 'undefined') return undefined;

    try {
        const raw = window.localStorage.getItem(key);

        if (!raw) return undefined;

        const parsed = JSON.parse(raw);

        if (fields.some(field => typeof parsed?.[field] !== 'number')) return undefined;

        return Object.fromEntries(fields.map(field => [ field, parsed[field] as number ])) as Record<K, number>;
    } catch {
        return undefined;
    }
};

/** `undefined` removes the key. */
const writeStored = (key: string, value: object | undefined): void => {
    if (typeof window === 'undefined') return;

    try {
        if (value === undefined) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
        return;
    }
};

export const getStoredFramePosition = (id: string): FramePositionOffset | undefined => readStored(POSITION_KEY_PREFIX + id, [ 'dx', 'dy' ]);

export const setStoredFramePosition = (id: string, offset: FramePositionOffset): void => writeStored(POSITION_KEY_PREFIX + id, offset);

export const getStoredFrameSize = (id: string): FrameSize | undefined => readStored(SIZE_KEY_PREFIX + id, [ 'width', 'height' ]);

export const setStoredFrameSize = (id: string, size: FrameSize): void => writeStored(SIZE_KEY_PREFIX + id, size);

type FrameListeners<T> = Map<string, Set<(value: T) => void>>;

const sizeListeners: FrameListeners<FrameSize> = new Map();
const positionListeners: FrameListeners<FramePositionOffset> = new Map();

/** Returns the unsubscribe. */
const subscribe = <T>(frames: FrameListeners<T>, id: string, listener: (value: T) => void) => {
    const listeners = frames.get(id) ?? new Set();

    listeners.add(listener);
    frames.set(id, listeners);

    return () => {
        listeners.delete(listener);

        if (!listeners.size) frames.delete(id);
    };
};

/** Told when `resizeFrame` sizes the frame; returns the unsubscribe. */
export const subscribeFrameSize = (id: string, listener: (size: FrameSize) => void) => subscribe(sizeListeners, id, listener);

/** Told when `moveFrame` moves the frame; returns the unsubscribe. */
export const subscribeFramePosition = (id: string, listener: (offset: FramePositionOffset) => void) => subscribe(positionListeners, id, listener);

/**
 * The window's code moving an open frame. A dragged one stays with the pointer, and the place is not
 * remembered as the user's.
 */
export const moveFrame = (id: string, offset: FramePositionOffset): void => positionListeners.get(id)?.forEach(listener => listener(offset));

/** The window's code sizing a user-resizable frame, open or not. */
export const resizeFrame = (id: string, size: FrameSize): void => {
    setStoredFrameSize(id, size);

    sizeListeners.get(id)?.forEach(listener => listener(size));
};

export const clearStoredFrameSize = (id: string): void => writeStored(SIZE_KEY_PREFIX + id, undefined);
