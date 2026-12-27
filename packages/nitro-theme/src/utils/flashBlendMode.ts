/**
 * Flash's blend modes (lower-cased from a `BLEND_<mode>` tag) as Pixi's.
 *
 * `add`, `multiply`, `screen` and `erase` always apply. The rest are Pixi's advanced blend modes,
 * which need the back buffer under WebGL; it would copy every frame, so it stays off and they draw
 * `normal` there (`setAdvancedBlendModes`).
 *
 * `invert` is `difference`, which matches Flash for a white source, so inverting text draws white
 * (`FLASH_INVERT_COLOR`). `layer` and `alpha` change nothing here.
 */
import { BLEND_MODES, Renderer, RendererType, WebGLRenderer } from 'pixi.js';

const STANDARD: Readonly<Record<string, BLEND_MODES>> = {
    add: 'add',
    multiply: 'multiply',
    screen: 'screen',
    erase: 'erase',
};

const ADVANCED: Readonly<Record<string, BLEND_MODES>> = {
    subtract: 'subtract',
    invert: 'difference',
    difference: 'difference',
    darken: 'darken',
    lighten: 'lighten',
    overlay: 'overlay',
    hardlight: 'hard-light',
};

/** What an inverting window draws in, so `difference` acts as `invert`. */
export const FLASH_INVERT_COLOR = '#ffffff';

let advancedBlendModes = false;

/** Advanced modes work under WebGPU, or WebGL with its back buffer. */
export const setAdvancedBlendModes = (renderer: Renderer): void => {
    const type = Number(renderer.type);

    advancedBlendModes = (type === Number(RendererType.WEBGPU))
        || ((type === Number(RendererType.WEBGL)) && !!(renderer as WebGLRenderer).backBuffer?.useBackBuffer);
};

/** `undefined` for `normal`, an unknown mode or one the renderer cannot draw. */
export const flashBlendMode = (mode: string | undefined): BLEND_MODES | undefined => {
    if (!mode) return undefined;

    const key = mode.toLowerCase();

    return STANDARD[key] ?? (advancedBlendModes ? ADVANCED[key] : undefined);
};
