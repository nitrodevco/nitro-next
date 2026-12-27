import type { Container } from 'pixi.js';

/** With what gives each field the keyboard. */
const fields = new Map<Container, () => void>();

/** Until the returned function is called. */
export const registerTabField = (node: Container, focus: () => void): (() => void) => {
    fields.set(node, focus);

    return () => {
        if (fields.get(node) === focus) fields.delete(node);
    };
};

/**
 * The next field in drawing order (parent before children) that nothing hides, or the previous with
 * `backwards`; none past either end. From a hidden `current`, the first or last.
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
 * Flash Player's Tab. The AS3 sets no `tabIndex`, so the order is the player's, taken from Habbo's
 * JavaScript client: by display list, staying put at either end.
 */
export const focusNextTabField = (current: Container, backwards: boolean): void => {
    let root = current;

    while (root.parent) root = root.parent;

    const next = findNextTabField(root, current, node => fields.has(node), backwards);

    if (next) fields.get(next)?.();
};
