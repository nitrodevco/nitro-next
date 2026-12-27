/**
 * The client's embedded fonts, in three bundles:
 * - `fonts.nitro`: the captured AIR outlines of the Latin glyphs and punctuation, with the SWF
 *   font's advances and kerning for every glyph it has. Nothing can be drawn without them, so
 *   `preloadFlashFonts` awaits them at boot.
 * - `fonts-extended.nitro`: the other scripts, which would almost triple the boot bundle for texts
 *   most sessions never show. Fetched the first time a text needs one of those glyphs, and the texts
 *   waiting on it then draw again.
 * - `font-faces.nitro`: `.ttf` faces for the browser's fallback (a missing or still loading glyph,
 *   or a raw `fontFamily` override). Registered with `document.fonts` but not awaited, as ~1.3MB is
 *   too much to hold up the first frame.
 */
import { NitroLogger } from '@nitrodevco/nitro-api';
import { GetAssetManager } from '@nitrodevco/nitro-renderer';

import { themeHost } from '../../host';
import { NativeFontBundle, NativeGlyphBundle } from './air32/types';
import { FLASH_FONT_FACES } from './flashFontFaces';
import { registerNativeFontBundle, registerNativeGlyphs, setMissingGlyphLoader } from './FlashTextRenderer';

/** A `.ttf` face as `document.fonts` needs it declared. */
interface BrowserFontFace {
    family: string;
    file: string;
    weight?: string;
    style?: string;
}

const FONT_BUNDLE = 'fonts';
const EXTENDED_FONT_BUNDLE = 'fonts-extended';
const FACE_BUNDLE = 'font-faces';

/**
 * The four Flash families with their weights and styles, plus the single-face aliases
 * `TEXT_STYLES` names for Pixi's canvas text.
 */
const BROWSER_FONT_FACES: readonly BrowserFontFace[] = [
    { family: 'Ubuntu', file: 'Ubuntu-R.ttf', weight: '400', style: 'normal' },
    { family: 'Ubuntu', file: 'Ubuntu-B.ttf', weight: '700', style: 'normal' },
    { family: 'Ubuntu', file: 'Ubuntu-I.ttf', weight: '400', style: 'italic' },
    { family: 'Ubuntu', file: 'Ubuntu-BI.ttf', weight: '700', style: 'italic' },
    { family: 'UbuntuCondensed', file: 'Ubuntu-C.ttf' },
    { family: 'Volter', file: 'Volter.ttf', weight: '400' },
    { family: 'Volter', file: 'Volter-Bold.ttf', weight: '700' },
    { family: 'Volter Bold', file: 'Volter-Bold.ttf' },
    { family: 'UbuntuBold', file: 'Ubuntu-B.ttf' },
    { family: 'UbuntuBoldItalics', file: 'Ubuntu-BI.ttf' },
    { family: 'UbuntuItalics', file: 'Ubuntu-I.ttf' },
    { family: 'VolterBold', file: 'Volter-Bold.ttf' },
];

let preloadPromise: Promise<void> | undefined;

/**
 * Adds every `.ttf` face to `document.fonts`. Until it resolves, fallback text draws in the
 * browser's default face.
 */
const registerBrowserFonts = async (): Promise<void> => {
    if (!await themeHost().loadAssetBundle(FACE_BUNDLE)) {
        NitroLogger.error(`Font faces failed to load: ${FACE_BUNDLE}`);

        return;
    }

    const assetManager = GetAssetManager();

    await Promise.all(BROWSER_FONT_FACES.map(async ({ family, file, weight, style }) => {
        const bytes = assetManager.getBundleBinary(FACE_BUNDLE, file);

        if (!bytes) return;

        try {
            document.fonts.add(await new FontFace(family, bytes, { weight, style }).load());
        } catch (err) {
            NitroLogger.error(`Failed to register font face ${family} (${file})`, err);
        }
    }));

    // `FontFace` has parsed the faces; the ~1.3 MB of `.ttf` bytes behind them are dead weight.
    assetManager.releaseBundleData(FACE_BUNDLE);
};

/**
 * The renderer's missing-glyph loader, run the first time a text needs a `fonts-extended` glyph. A
 * face that fails to register keeps drawing those texts in browser text; the others still get
 * theirs.
 */
const loadExtendedGlyphs = async (): Promise<void> => {
    if (!await themeHost().loadAssetBundle(EXTENDED_FONT_BUNDLE)) {
        NitroLogger.error(`Font bundle failed to load: ${EXTENDED_FONT_BUNDLE}`);

        return;
    }

    for (const face of FLASH_FONT_FACES) {
        const bundle = GetAssetManager().getBundleFile<NativeGlyphBundle>(EXTENDED_FONT_BUNDLE, face.bundle);

        try {
            if (bundle) registerNativeGlyphs(face.family, face.weight, face.style, bundle);
            else NitroLogger.error(`Missing glyph bundle in ${EXTENDED_FONT_BUNDLE}.nitro: ${face.bundle}`);
        } catch (err) {
            NitroLogger.error(`Failed to register the glyphs of ${face.bundle}`, err);
        }
    }

    GetAssetManager().releaseBundleData(EXTENDED_FONT_BUNDLE);
};

/**
 * Loads the captured bundles and registers every face once. Awaited before the first view renders,
 * so no text falls back to the browser for want of a font.
 */
export const preloadFlashFonts = (): Promise<void> => {
    preloadPromise ??= (async () => {
        // The browser faces are only a fallback, so they are not awaited.
        void registerBrowserFonts();

        if (!await themeHost().loadAssetBundle(FONT_BUNDLE)) {
            NitroLogger.error(`Font bundle failed to load: ${FONT_BUNDLE}`);

            return;
        }

        for (const face of FLASH_FONT_FACES) {
            const bundle = GetAssetManager().getBundleFile<NativeFontBundle>(FONT_BUNDLE, face.bundle);

            if (bundle) registerNativeFontBundle(face.family, face.weight, face.style, bundle);
            else NitroLogger.error(`Missing font bundle in ${FONT_BUNDLE}.nitro: ${face.bundle}`);
        }

        // The renderer holds the bundles it registered; this only drops the asset manager's map.
        GetAssetManager().releaseBundleData(FONT_BUNDLE);

        setMissingGlyphLoader(loadExtendedGlyphs);
    })();

    return preloadPromise;
};
