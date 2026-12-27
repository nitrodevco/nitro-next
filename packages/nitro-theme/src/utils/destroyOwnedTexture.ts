import { TextureUtils } from '@nitrodevco/nitro-renderer';
import { Texture, TextureSource } from 'pixi.js';

/**
 * Destroys a texture the client made itself (rasterised text, a baked gradient, a preview) with its
 * source.
 *
 * Pixi v8 keeps a render group's batches and their bound sources until its structure changes, so
 * destroying a source still bound by a batch throws (`was destroyed while a shader still uses it`)
 * and stops the ticker. So the batches of every container `TextureUtils` watches are rebuilt first,
 * as `TextureUtils.destroyTexture` does.
 *
 * The WebGPU batcher also caches every texture bind group, each listening for `change` on its
 * sources and samplers, so destroying a drawn source warns "was destroyed while still bound to a
 * shader". The rebuilt batches no longer use those groups, so the `change` listeners are dropped
 * first.
 */
export const destroyOwnedTexture = (texture: Texture | null | undefined): void => {
    if (!texture || texture.destroyed) return;

    TextureUtils.rebuildWatchedBatches();

    const source: TextureSource | undefined = texture.source;

    if (source && !source.destroyed) {
        source.removeAllListeners('change');

        // The sampler goes with the source only if the source made it; a shared style keeps its
        // listeners.
        if ((source as unknown as { _ownsStyle?: boolean })._ownsStyle) source.style?.removeAllListeners('change');
    }

    texture.destroy(true);
};
