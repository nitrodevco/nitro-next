/**
 * The state behind `ModalDialog` / `ModalLayer`: the one container that is context 3's desktop, and
 * the open modals in the order built, which is the order Flash adds them. The newest one's
 * background shows.
 */
import { Container } from 'pixi.js';

let modalLayer: Container | null = null;
let modalStack: readonly string[] = [];

const listeners = new Set<() => void>();

const emit = () => listeners.forEach(listener => listener());

/** Told whenever the layer or stack changes. */
export const subscribeModalLayer = (listener: () => void) => {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
};

export const getModalLayer = (): Container | null => modalLayer;

export const setModalLayer = (node: Container | null) => {
    modalLayer = node;

    emit();
};

/** Oldest first. */
export const getModalStack = (): readonly string[] => modalStack;

export const pushModal = (id: string) => {
    modalStack = [ ...modalStack, id ];

    emit();
};

export const removeModal = (id: string) => {
    modalStack = modalStack.filter(entry => (entry !== id));

    emit();
};

/** A `FloatingPopup` inside one stops at it. */
const modalDialogContainers = new WeakSet<Container>();

export const markModalDialogContainer = (node: Container, isModal: boolean) => {
    if (isModal) modalDialogContainers.add(node);
    else modalDialogContainers.delete(node);
};

export const isModalDialogContainer = (node: Container): boolean => modalDialogContainers.has(node);
