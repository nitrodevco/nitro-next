/**
 * Loads the UI theme at boot out of the window manager library's bundle (`habbo-window-manager-com`),
 * which turbo-admin builds from the client release, and hands it to what the themed components read:
 *
 * - the variants go into `themeRegistry`;
 * - each sprite `theme-<x>` becomes the texture key `<x>-src` in `usePixiTexture`'s cache, so a lookup
 *   during render never builds a texture;
 * - the decoded sheet goes to `themeSprites.ts`, which cuts standalone copies for tiling and shadows;
 * - `text-styles.json` and `text-faces.json`, both optional, let a theme pack set its own text.
 *
 * A theme pack that does not load falls back to the hotel's theme. If that fails too, the chrome is
 * missing and the error is on the console, on purpose: a silent slow path hides regressions.
 */
import { GetAssetManager } from '@nitrodevco/nitro-renderer';
import { SpritesheetData, Texture } from 'pixi.js';

import { registerThemeTexture, resetThemeTextures, textureFromCanvas } from '../hooks/usePixiTexture';
import { themeHost } from '../host';
import { LibrarySkinSheet, withLibrarySkins } from './librarySkins';
import { setFontFaceOverrides, setTextStyleOverrides } from './textStyles';
import { registerThemeVariants, themeTextureAliases, ThemeVariantsData } from './themeRegistry';
import { registerThemeAtlas, registerThemeSprite, resetThemeSprites, themeTextureKeys } from './themeSprites';

/** What the theme's sheet and its manifest are named after, in whichever bundle carries them. */
const THEME_NAME = 'theme';

/** The bundle that carries the theme: the window manager library's. */
const BUNDLE_NAME = 'habbo-window-manager-com';

/** `theme-variants.json`, by the name `getBundleFile` knows a bundle's JSON by. */
const THEME_VARIANTS_FILE = 'theme-variants';

/** `text-styles.json`: the text styles the theme sets in place of the client's (`TextStyleOverrides`). */
const TEXT_STYLES_FILE = 'text-styles';

/** `text-faces.json`: the faces the theme draws in place of those a layout names itself (`FontFaceOverrides`). */
const TEXT_FACES_FILE = 'text-faces';

/** The bundle the theme was last loaded from (`preloadThemeAssets`). */
let themeBundle = BUNDLE_NAME;

/** The loaded theme sheet's manifest frames, by sprite name - their sizes, for the skin map (`themeSkinSprites`); kept with the bundle's data. */
export const themeSheetFrames = (): SpritesheetData['frames'] | undefined => GetAssetManager().getBundleFile<SpritesheetData>(themeBundle, `${THEME_NAME}_spritesheet`)?.frames;

/** A library skin's sheet drawn from its bitmap; `undefined` when a canvas cannot read that. */
const drawLibrarySheet = ({ asset, width, height, pieces }: LibrarySkinSheet): HTMLCanvasElement | undefined => {
    const texture: Texture | undefined = GetAssetManager().getTexture(asset);
    const image = texture?.source.resource as CanvasImageSource | undefined;
    const canvas = document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');

    if (!texture || !image || !ctx) return undefined;

    for (const { frame, x, y, alpha } of pieces) {
        ctx.globalAlpha = alpha;
        ctx.drawImage(image, texture.frame.x + frame.x, texture.frame.y + frame.y, frame.width, frame.height, x, y, frame.width, frame.height);
    }

    return canvas;
};

/**
 * Loads the theme from its bundle - the window manager's, or another the host serves a theme under:
 * art that changed is a bundle of its own, a bundle once fetched being kept by its name
 * (`resetThemeArtCaches` first, so nothing cut from the old art is drawn again).
 */
export const preloadThemeAssets = async (bundle: string = BUNDLE_NAME): Promise<void> => {
    if (!await themeHost().loadAssetBundle(bundle)) return;

    const assetManager = GetAssetManager();
    // The sheet and its manifest are named after the theme, whatever bundle carries them.
    const manifest = assetManager.getBundleFile<SpritesheetData>(bundle, `${THEME_NAME}_spritesheet`);
    // `processNitroBundle` registers the sheet itself under the manifest's own name.
    const sheet = assetManager.getTexture(`${THEME_NAME}_spritesheet`);

    const variants = assetManager.getBundleFile<ThemeVariantsData>(bundle, THEME_VARIANTS_FILE);

    if (!manifest?.frames || !sheet) return;

    themeBundle = bundle;

    const library = variants && withLibrarySkins(variants, asset => !!assetManager.getTexture(asset));

    if (library) registerThemeVariants(library.theme);

    setTextStyleOverrides('theme', assetManager.getBundleFile(bundle, TEXT_STYLES_FILE));
    setFontFaceOverrides('theme', assetManager.getBundleFile(bundle, TEXT_FACES_FILE));

    // A sprite the hotel replaced (`asset.overlays`, put in the asset manager as the bundle loaded) is a
    // texture of its own: drawn as it is, and sliced from its own bitmap.
    const overlays = new Map<string, { x: number; y: number; width: number; height: number; image: CanvasImageSource }>();

    for (const [ key, asset ] of themeTextureKeys(Object.keys(manifest.frames), themeTextureAliases())) {
        const texture: Texture | undefined = assetManager.getTexture(asset);

        if (!texture) continue;

        registerThemeTexture(key, texture);

        if (texture.source !== sheet.source && texture.source.resource) overlays.set(asset, { x: texture.frame.x, y: texture.frame.y, width: texture.frame.width, height: texture.frame.height, image: texture.source.resource as CanvasImageSource });
    }

    // The `ImageBitmap` the bundle decoded to: a `CanvasImageSource`, which is all a slice needs.
    const image: CanvasImageSource | undefined = sheet.source.resource;

    if (!image) return;

    registerThemeAtlas({ image }, manifest.frames, themeTextureAliases(), overlays);

    for (const sheetOf of library?.sheets ?? []) {
        const canvas = drawLibrarySheet(sheetOf);

        if (!canvas) continue;

        registerThemeTexture(sheetOf.textureKey, textureFromCanvas(canvas, sheetOf.textureKey));
        registerThemeSprite(sheetOf.textureKey, canvas);
    }

    // The bundle's data is kept: the window manager's carries the library's templates too, which
    // `useTemplate` reads as they are drawn.
};

/** Forgets the theme's art - its textures, its sheet and all cut from them - before new art is loaded (`preloadThemeAssets`). */
export const resetThemeArtCaches = (): void => {
    resetThemeTextures();
    resetThemeSprites();
};
