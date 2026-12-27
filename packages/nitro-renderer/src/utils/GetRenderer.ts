import { AutoDetectOptions, autoDetectRenderer, Renderer, TextureSource } from 'pixi.js';

import { installAdditiveBatcher } from './AdditiveBatcher';

let renderer: Renderer;

// Every texture samples its nearest pixel, as Flash's bitmaps drew with `smoothing = false`. Set as
// the module loads, not with the renderer: a source keeps the mode it was created with, and the
// avatar libraries (`hh_human_body`, `hh_human_item`, `habbo-avatar-render-lib`) start loading
// before the client's renderer is up. When they won the race, the avatar shadow, drawn straight from
// `hh_human_body` in the room, was smoothed at every zoom past 1.
TextureSource.defaultOptions.scaleMode = 'nearest';

const ApplyTextureDefaults = () => {
    // Additive sprites batch with normal ones (`AdditiveBatcher`; also installed when it loads).
    installAdditiveBatcher();
};

/**
 * `destroyEvents` defaults to `true` for nitro-imager's headless use: no canvas is ever attached to
 * a page, so Pixi's EventSystem is wasted setup. A caller that attaches this renderer to an
 * interactive canvas passes `false`, as nothing re-attaches events once destroyed. The client takes
 * neither path: `PixiApplicationRoot` hands @pixi/react's own renderer to `SetRenderer`, which
 * leaves events alone.
 */
export const PrepareRenderer = async (options: Partial<AutoDetectOptions>, { destroyEvents = true }: { destroyEvents?: boolean } = {}): Promise<Renderer> => {
    ApplyTextureDefaults();

    renderer = await autoDetectRenderer(options);

    if (destroyEvents) renderer.events?.destroy();

    return renderer;
};

/**
 * Adopts an already-created renderer (e.g. one owned by a @pixi/react <Application>) as the shared
 * one, so the room and UI render through a single GPU context and share textures without
 * re-uploading them. Unlike `PrepareRenderer`, it does not destroy `renderer.events`, which the UI
 * needs for interactivity.
 */
export const SetRenderer = (r: Renderer) => {
    ApplyTextureDefaults();

    renderer = r;
};

export const GetRenderer = () => renderer;
