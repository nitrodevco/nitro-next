import type { Container } from 'pixi.js';

/** The fields Tab stops at, by the container each is drawn in, with what gives it the keyboard. */
const fields = new Map<Container, () => void>();

/** Adds a field to the Tab order until the function returned is called. */
export const registerTabField = (node: Container, focus: () => void): (() => void) => {
    fields.set(node, focus);

    return () => {
        if (fields.get(node) === focus) fields.delete(node);
    };
};

/**
 * The field Tab goes to from `current`, or with `backwards` (Shift) the one before it: the next one in
 * drawing order, a parent before its children, that nothing hides. There is none after the last or
 * before the first. From a `current` that is hidden itself it is the first field, or the last.
 */
export const findNextTabField = (root: Container, current: Container, isField: (node: Container) => boolean, backwards: boolean): Container | undefined => {
    const stops: Container[] = [];
    const collect = (node: Container) => {
        if ((node !== root) && !node.visible) return;
        if ((node === current) || isField(node)) stops.push(node);

        for (const child of node.children) collect(child);
    };

    collect(root);

    if (backwards) stops.reverse();

    return stops[stops.indexOf(current) + 1];
};

/**
 * Moves the keyboard from the field drawn in `current` to the next one, as Flash Player does on Tab. The
 * AS3 sets no `tabIndex`, so the order is the player's own; it is taken from Sulake's JavaScript one
 * (habbo-js `runtime/UnknownDisplayObjectContainer_ebb78a.js`), which goes by the display list and
 * leaves the keyboard where it is at either end.
 */
export const focusNextTabField = (current: Container, backwards: boolean): void => {
    let root = current;

    while (root.parent) root = root.parent;

    const next = findNextTabField(root, current, node => fields.has(node), backwards);

    if (next) fields.get(next)?.();
};
