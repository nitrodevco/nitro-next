import { Container as PixiContainer, Point } from 'pixi.js';

export interface GlobalRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export const getGlobalRect = (node: PixiContainer): GlobalRect => {
    // Not `getGlobalPosition`, which maps `.x` / `.y` through the parent and misses the node's own
    // yoga offset (every list row reported the list's top).
    const global = node.toGlobal(new Point(0, 0));
    const computed = node.layout?.computedLayout;

    return {
        x: global.x,
        y: global.y,
        width: computed?.width ?? node.width,
        height: computed?.height ?? node.height,
    };
};
