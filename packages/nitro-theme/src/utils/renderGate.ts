/**
 * Draws the app's frame only when something changed, as Flash redrew only changed regions; otherwise
 * Pixi redraws everything every tick (an idle room cost ~76 draw calls at 60 fps).
 *
 * Pixi already records scene changes per render group (`structureDidChange`, `childrenToUpdate`,
 * `childrenRenderablesToUpdate`, `onRender`). Also caught: renders into textures, texture source
 * updates, pending layout walks and resizes. As a backstop a frame is drawn at least once a second,
 * so a missed change is late, never lost.
 */
import { Application, Container, RenderGroup, TextureSource, UPDATE_PRIORITY } from 'pixi.js';

import { isLayoutWalkPending } from './layoutWalkGate';

const MAX_IDLE_MS = 1000;

let dirty = true;
let sourcesPatched = false;

/** Something outside the scene graph changed what is on screen: draw the next frame. */
export const invalidateFrame = (): void => {
    dirty = true;
};

const isGroupDirty = (group: RenderGroup): boolean => {
    if (group.structureDidChange || (group.childrenRenderablesToUpdate.index > 0)) return true;

    const internals = group as unknown as { _onRenderContainers: Container[] };

    if (internals._onRenderContainers.length) return true;

    for (const depth in group.childrenToUpdate) {
        if (group.childrenToUpdate[depth].index > 0) return true;
    }

    for (const child of group.renderGroupChildren) {
        if (isGroupDirty(child)) return true;
    }

    return false;
};

/** Every texture source's content update (`source.update()`) dirties the frame; once per page. */
const patchTextureSources = (): void => {
    if (sourcesPatched) return;

    sourcesPatched = true;

    const prototype = TextureSource.prototype as unknown as { update: (this: TextureSource) => void };
    const update = prototype.update;

    prototype.update = function (this: TextureSource) {
        dirty = true;

        update.call(this);
    };
};

/**
 * Gates the ticker's `app.render` on the dirty flag. Renders into textures still run when asked, and
 * dirty it.
 */
export const gateRendering = (app: Application): void => {
    const renderer = app.renderer;
    const render = renderer.render.bind(renderer);

    patchTextureSources();

    renderer.render = ((...args: Parameters<typeof render>) => {
        const [ options ] = args;

        // A render into a texture: what shows that texture changed with it.
        if (options && (typeof options === 'object') && ('target' in options) && options.target) dirty = true;
        else if (args.length > 1) dirty = true;

        return render(...args);
    }) as typeof renderer.render;

    renderer.on('resize', invalidateFrame);

    let lastRender = -Infinity;

    const tick = () => {
        const now = performance.now();
        const group = app.stage.renderGroup;

        if (!dirty && group && !isGroupDirty(group) && !isLayoutWalkPending() && ((now - lastRender) < MAX_IDLE_MS)) return;

        lastRender = now;

        app.render();

        // After the render, so what it drew into textures itself (a text's canvas) does not dirty
        // the next.
        dirty = false;
    };

    // The listener `TickerPlugin` added: `app.render` itself, called on `app`.
    const { render: tickerRender } = app as unknown as { render: () => void };

    app.ticker.remove(tickerRender, app);
    app.ticker.add(tick, undefined, UPDATE_PRIORITY.LOW);
};
