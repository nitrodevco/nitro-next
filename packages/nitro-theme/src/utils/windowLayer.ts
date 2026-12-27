/**
 * The state behind `WindowLayer`, window context 1's desktop
 * (`HabboWindowManagerComponent.getDesktop(1)`).
 *
 * Flash puts a window on its context's desktop wherever it was built, so `activate()` orders them
 * all together. A `Frame` is where React mounts it, and one mounted over the room canvas cannot be
 * raised past other windows (the stage does not sort by z-index). So a frame not already on a
 * desktop moves its container into this layer after mount, as `ModalDialog` and `FloatingPopup` do.
 */
import { Container } from 'pixi.js';
import { createContext } from 'react';

let windowLayer: Container | null = null;

const listeners = new Set<() => void>();

/** Told when the layer is mounted or torn down. */
export const subscribeWindowLayer = (listener: () => void) => {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
};

export const getWindowLayer = (): Container | null => windowLayer;

export const setWindowLayer = (node: Container | null) => {
    windowLayer = node;

    listeners.forEach(listener => listener());
};

/**
 * True in anything that already places its own window: the layer and every `Frame` (a nested frame
 * is part of its window).
 */
export const WindowPlacedContext = createContext(false);
