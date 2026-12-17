/**
 * The window skins build 140 added for wired's windows, cut from the window manager library's own bitmaps
 * where the served theme has none: `frame` 8 (`habbo_skin_frame_dialog` in `habbo_window_layout_frame_dialog`),
 * the cutscene `border` 17 and the choice `border` 18 (`habbo_skin_border_17`, `habbo_skin_border_18` in
 * `habbo_window_layout_cutscene_choice`).
 *
 * The theme bundle carries the bitmaps as soon as the library has them, its variants only once its theme was
 * built from that release; until then these windows would fall back to the default chrome. A variant the
 * theme has is never replaced.
 */
import type { SpriteFrame } from './spriteFrame';
import type { ThemeVariantsData } from './themeRegistry';

/** The frame's title bar is tinted and its body is not (`colorize="false"`): the bitmap's rows above and below this. */
const TITLE_BAR_HEIGHT = 47;

/** `habbo_window_layout_cutscene_choice`: its face and its outline are both blended at this. */
const CHOICE_BLEND = 0.9375;

/** One piece of a library bitmap drawn into a skin's own sheet, at `x`, `y` in it. */
export interface LibrarySkinPiece {
    frame: SpriteFrame;
    x: number;
    y: number;
    alpha: number;
}

/** A sheet cut from a library bitmap, registered under its texture key. */
export interface LibrarySkinSheet {
    textureKey: string;
    /** The library's asset name. */
    asset: string;
    width: number;
    height: number;
    pieces: readonly LibrarySkinPiece[];
}

interface LibrarySkin {
    sheets: readonly LibrarySkinSheet[];
    /** The variants it stands for, by cascade key then variant id. */
    variants: ThemeVariantsData['variants'];
    cascade?: ThemeVariantsData['cascade'];
}

const FRAME_ASSET = 'habbo-window-manager-com-ubuntu_frame_dialog';
const CUTSCENE_ASSET = 'habbo-window-manager-com-habbo_cutscene_borders';

const whole = (x: number, y: number, width: number, height: number, alpha = 1): LibrarySkinPiece => ({ frame: { x, y, width, height }, x: 0, y: 0, alpha });

const FRAME_SLICES = { kind: 'nineSlice', leftWidth: 64, topHeight: TITLE_BAR_HEIGHT, rightWidth: 10, bottomHeight: 10 } as const;

/** `border` 18 in one state: the bitmap keeps the three states side by side, the face above its outline. */
const choiceSkin = (variant: string, x: number): LibrarySkin => {
    const textureKey = `library-border-${variant}-src`;

    return {
        sheets: [ { textureKey, asset: CUTSCENE_ASSET, width: 9, height: 9, pieces: [ whole(x, 18, 9, 9, CHOICE_BLEND), whole(x, 28, 9, 9, CHOICE_BLEND) ] } ],
        variants: { border: { [variant]: { layer: { kind: 'nineSlice', textureKey, leftWidth: 4, topHeight: 4, rightWidth: 4, bottomHeight: 4 } } } },
    };
};

/** `border` 18's variants by the state its window's code puts its face and outline in (`WINDOW_STATE_HOVERING`, `PRESSED`). */
export const CUTSCENE_CHOICE_VARIANTS = { default: '18', hovering: '18-hovering', pressed: '18-pressed' } as const;

const SKINS: readonly LibrarySkin[] = [
    {
        sheets: [
            { textureKey: 'library-frame-8-src', asset: FRAME_ASSET, width: 80, height: 78, pieces: [ whole(0, 0, 80, TITLE_BAR_HEIGHT) ] },
            { textureKey: 'library-frame-8-plain-src', asset: FRAME_ASSET, width: 80, height: 78, pieces: [ { frame: { x: 0, y: TITLE_BAR_HEIGHT, width: 80, height: 31 }, x: 0, y: TITLE_BAR_HEIGHT, alpha: 1 } ] },
        ],
        variants: {
            frame: {
                8: {
                    tintColor: '#4da7d1',
                    layout: { minWidth: 74, minHeight: 57 },
                    dropShadow: { distance: 3, angle: 45, color: '#000000', alpha: 0.28, blur: 3 },
                    layer: { ...FRAME_SLICES, textureKey: 'library-frame-8-src' },
                    plain: { ...FRAME_SLICES, textureKey: 'library-frame-8-plain-src' },
                },
            },
            header: {
                8: {
                    textStyle: 'u_frame_title',
                    textColor: '#ffffff',
                    layout: { position: 'relative', height: TITLE_BAR_HEIGHT },
                    captionAt: { left: 72, top: 22 },
                    closeAt: { right: 9, top: 22 },
                } as ThemeVariantsData['variants'][string][string],
            },
            contentArea: { 8: { layout: { marginLeft: 3, marginTop: 3, marginRight: 3, marginBottom: 3 } } },
        },
        cascade: { frame: { 8: { header: '8', contentArea: '8', closeButton: '3', scaler: '3' } } },
    },
    {
        sheets: [ { textureKey: 'library-border-17-src', asset: CUTSCENE_ASSET, width: 17, height: 17, pieces: [ whole(0, 0, 17, 17) ] } ],
        variants: { border: { 17: { layer: { kind: 'nineSlice', textureKey: 'library-border-17-src', leftWidth: 8, topHeight: 8, rightWidth: 8, bottomHeight: 8 } } } },
    },
    choiceSkin(CUTSCENE_CHOICE_VARIANTS.default, 0),
    choiceSkin(CUTSCENE_CHOICE_VARIANTS.hovering, 10),
    choiceSkin(CUTSCENE_CHOICE_VARIANTS.pressed, 20),
];

/**
 * The theme with the library's skins it lacks, and the sheets those draw from. A skin is added whole or
 * not at all: only when the library has its bitmaps and the theme has none of its variants.
 */
export const withLibrarySkins = (theme: ThemeVariantsData, hasAsset: (asset: string) => boolean): { theme: ThemeVariantsData; sheets: LibrarySkinSheet[] } => {
    const variants = { ...theme.variants };
    const cascade = { ...theme.cascade };
    const sheets: LibrarySkinSheet[] = [];

    for (const skin of SKINS) {
        const entries = Object.entries(skin.variants);

        if (!skin.sheets.every(sheet => hasAsset(sheet.asset))) continue;

        if (entries.some(([ key, added ]) => Object.keys(added).some(id => variants[key]?.[id]))) continue;

        for (const [ key, added ] of entries) variants[key] = { ...variants[key], ...added };

        for (const [ key, added ] of Object.entries(skin.cascade ?? {})) cascade[key] = { ...cascade[key], ...added };

        sheets.push(...skin.sheets);
    }

    return { theme: sheets.length ? { ...theme, variants, cascade } : theme, sheets };
};
