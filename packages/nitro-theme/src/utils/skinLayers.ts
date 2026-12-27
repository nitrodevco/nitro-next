/**
 * The rules turning a Flash skin's entities into the layers the theme draws
 * (`BackgroundLayerConfig`), shared by theme builders (turbo-admin's, `SkinArt` in turbo-cloud).
 *
 * A skin state is a `<template>` (sheet regions) and a `<layout>` (where each sits, and how it
 * follows a resize). `fixed` stays, `move` shifts by the size gained, `strech` / `tiled` grow by it
 * (a 1x1 region is a fill), `center` re-centres. A group becomes:
 * - a nine-slice (`NineSliceLayer`) for a grid of `fixed` / `strech` / `move` columns and rows over
 *   the whole skin, or one repeating its centre when the middle tiles on an axis;
 * - a sprite (`SpriteLayer`) for one entity over the whole skin;
 * - else a `composite` of pieces (`CompositeLayer`), tiled ones as `tile` layers.
 *
 * Only rules here: reading and drawing bitmaps is the builder's, through `SkinArtKey`.
 */
import type { BackgroundLayerConfig } from '../layer/BackgroundLayer';
import type { CompositeLayerPieceProps } from '../layer/CompositeLayer';

export type SkinLayer = BackgroundLayerConfig;

/** Anything else, `stretch` included, is `fixed`. */
export type SkinScale = 'fixed' | 'move' | 'strech' | 'tiled' | 'center';

export interface SkinRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

/** One entity of a skin state, as the renderer draws it. */
export interface SkinPiece {
    name: string;
    /** Where the layout puts it at the skin's own size. */
    at: SkinRect;
    /** Its region of the sheet. */
    from: SkinRect;
    h: SkinScale;
    v: SkinScale;
}

/** A skin state's size - every piece's extent - and every piece it draws. */
export interface SkinStateGeometry {
    width: number;
    height: number;
    pieces: readonly SkinPiece[];
}

/** A bitmap a layer names, for the builder to draw. */
export type SkinArt =
    /** Drawn where the renderer puts them at the skin's own size. */
    | { kind: 'sheet'; pieces: readonly SkinPiece[] }
    /** Drawn where the renderer puts them in a window of this size. */
    | { kind: 'sized'; pieces: readonly SkinPiece[]; width: number; height: number }
    /** One piece's region of the sheet, as it is. */
    | { kind: 'piece'; piece: SkinPiece };

/** Draws `art` and returns its texture key. `part` names a piece whose bitmap is its own within the group. */
export type SkinArtKey = (art: SkinArt, part?: string) => string;

export const isTiledSkinPiece = (piece: SkinPiece): boolean => piece.h === 'tiled' || piece.v === 'tiled';

/** At the skin's own size; `center` is centred. */
export const skinPieceNaturalRect = (piece: SkinPiece, width: number, height: number): SkinRect => ({
    x: piece.h === 'center' ? Math.floor((width / 2) - (piece.from.width / 2)) : piece.at.x,
    y: piece.v === 'center' ? Math.floor((height / 2) - (piece.from.height / 2)) : piece.at.y,
    // Every other mode copies the region's own pixels.
    width: (piece.h === 'strech' || piece.h === 'tiled') ? piece.at.width : piece.from.width,
    height: (piece.v === 'strech' || piece.v === 'tiled') ? piece.at.height : piece.from.height,
});

/**
 * The nine-slice insets of a group, when it is one: columns of a `fixed`, a `strech` and a `move`
 * run (any may be missing), rows likewise, covering the skin. The grid is the whole state's
 * (`grid`), not the group's: a frame's untinted body starts under its title bar, and sliced alone
 * its empty rows above would be the stretched middle.
 */
export const skinNineSlice = (pieces: readonly SkinPiece[], width: number, height: number, grid: readonly SkinPiece[] = pieces): [ number, number, number, number ] | undefined => {
    if (!pieces.length || pieces.some(piece => piece.h === 'center' || piece.v === 'center' || piece.h === 'tiled' || piece.v === 'tiled')) return undefined;

    const edge = (axis: 'h' | 'v', mode: SkinScale): [ number, number ] | undefined => {
        const spans = grid.filter(piece => piece[axis] === mode).map(piece => (axis === 'h' ? [ piece.at.x, piece.at.x + piece.at.width ] : [ piece.at.y, piece.at.y + piece.at.height ]));

        if (!spans.length) return undefined;

        const start = Math.min(...spans.map(span => span[0]));
        const end = Math.max(...spans.map(span => span[1]));

        return [ start, end ];
    };

    const [ left, right ] = [ edge('h', 'fixed'), edge('h', 'move') ];
    const [ top, bottom ] = [ edge('v', 'fixed'), edge('v', 'move') ];
    const leftWidth = left ? left[1] : 0;
    const rightWidth = right ? width - right[0] : 0;
    const topHeight = top ? top[1] : 0;
    const bottomHeight = bottom ? height - bottom[0] : 0;

    // In the cell its modes name: fixed columns left of the stretch, moving ones right.
    const fits = pieces.every((piece) => {
        const inColumn = piece.h === 'fixed' ? (piece.at.x + piece.at.width <= leftWidth) : piece.h === 'move' ? (piece.at.x >= width - rightWidth) : (piece.at.x >= leftWidth && piece.at.x + piece.at.width <= width - rightWidth);
        const inRow = piece.v === 'fixed' ? (piece.at.y + piece.at.height <= topHeight) : piece.v === 'move' ? (piece.at.y >= height - bottomHeight) : (piece.at.y >= topHeight && piece.at.y + piece.at.height <= height - bottomHeight);

        return inColumn && inRow;
    });

    return fits ? [ leftWidth, topHeight, rightWidth, bottomHeight ] : undefined;
};

/** All but the pieces that tile or re-centre on their own. */
export const skinGrid = (state: SkinStateGeometry): SkinPiece[] => state.pieces.filter(piece => piece.h !== 'center' && piece.v !== 'center' && piece.h !== 'tiled' && piece.v !== 'tiled');

const coversSkin = (piece: SkinPiece, state: SkinStateGeometry): boolean => piece.at.x === 0 && piece.at.y === 0 && piece.at.width === state.width && piece.at.height === state.height;

/**
 * A composite piece placed as the renderer places the entity. `CompositeLayer` stretches a `tiled`
 * bitmap rather than repeating it, so a group with a tile uses `tile` layers where it can.
 */
const compositePiece = (piece: SkinPiece, textureKey: string, width: number, height: number): CompositeLayerPieceProps => {
    const field: CompositeLayerPieceProps = { textureKey };

    if (piece.h === 'move') {
        field.right = width - (piece.at.x + piece.at.width);
        field.width = piece.from.width;
    } else if (piece.h === 'strech' || piece.h === 'tiled') {
        field.left = piece.at.x;
        field.right = width - (piece.at.x + piece.at.width);
    } else if (piece.h === 'center') {
        field.width = piece.from.width;
        field.alignSelf = 'center';
    } else {
        field.left = piece.at.x;
        field.width = piece.from.width;
    }

    if (piece.v === 'move') {
        field.bottom = height - (piece.at.y + piece.at.height);
        field.height = piece.from.height;
    } else if (piece.v === 'strech' || piece.v === 'tiled') {
        field.top = piece.at.y;
        field.bottom = height - (piece.at.y + piece.at.height);
    } else if (piece.v === 'center') {
        field.height = piece.from.height;
        field.alignSelf = 'center';
    } else {
        field.top = piece.at.y;
        field.height = piece.from.height;
    }

    return field;
};

/**
 * A grid whose middle tiles on one axis (a scrollbar lift): a nine-slice repeating its centre, with
 * the tile drawn once in its sheet so the centre is the repeating bitmap. An axis every piece keeps
 * `fixed` is not sliced, as the skin and its window are that size across.
 */
const repeatingNineSlice = (pieces: readonly SkinPiece[], state: SkinStateGeometry, art: SkinArtKey): BackgroundLayerConfig | undefined => {
    const tiled = pieces.filter(isTiledSkinPiece);
    const axis = tiled.every(piece => piece.v === 'tiled' && piece.h !== 'tiled') ? 'y' : tiled.every(piece => piece.h === 'tiled' && piece.v !== 'tiled') ? 'x' : undefined;

    if (!tiled.length || !axis || pieces.some(piece => piece.h === 'center' || piece.v === 'center')) return undefined;

    // One tile size, or the centre is no single bitmap.
    const sizes = new Set(tiled.map(piece => (axis === 'y' ? piece.from.height : piece.from.width)));

    if (sizes.size !== 1) return undefined;

    const asGrid = pieces.map(piece => ({ ...piece, h: piece.h === 'tiled' ? 'strech' : piece.h, v: piece.v === 'tiled' ? 'strech' : piece.v }));
    const insets = skinNineSlice(asGrid, state.width, state.height);

    if (!insets) return undefined;

    const [ left, top, right, bottom ] = insets;
    const fixedAcross = (key: 'h' | 'v') => pieces.every(piece => piece[key] === 'fixed');
    const [ leftWidth, rightWidth ] = fixedAcross('h') ? [ 0, 0 ] : [ left, right ];
    const [ topHeight, bottomHeight ] = fixedAcross('v') ? [ 0, 0 ] : [ top, bottom ];

    // The tiles must be the whole centre on their axis, or the repeat would reach other pieces.
    const centred = tiled.every(piece => (axis === 'y'
        ? piece.at.y === top && piece.at.y + piece.at.height === state.height - bottom
        : piece.at.x === left && piece.at.x + piece.at.width === state.width - right));

    if (!centred || leftWidth + rightWidth >= state.width || topHeight + bottomHeight >= state.height) return undefined;

    const tile = [ ...sizes ][0];
    const width = axis === 'x' ? left + tile + right : state.width;
    const height = axis === 'y' ? top + tile + bottom : state.height;

    return { kind: 'nineSlice', textureKey: art({ kind: 'sized', pieces, width, height }), leftWidth, topHeight, rightWidth, bottomHeight, repeat: axis };
};

/**
 * One sprite, nine-slice or, for a group that is neither (a face whose `center` curves re-centre), a
 * composite of every piece; plus a `tile` layer per piece that tiles on its own. A nine-slice never
 * goes into a composite, which would stretch its sheet whole.
 *
 * `artSized`: the component's box is its art (a bubble's pointer, a button's state face), not sized
 * by its layout.
 */
export const skinGroupLayers = (pieces: readonly SkinPiece[], state: SkinStateGeometry, artSized: boolean, art: SkinArtKey): BackgroundLayerConfig[] => {
    const { width, height } = state;
    const layers: BackgroundLayerConfig[] = [];
    const tiled = pieces.filter(isTiledSkinPiece);
    const rest = pieces.filter(piece => !tiled.includes(piece));
    const repeating = repeatingNineSlice(pieces, state, art);

    if (repeating) return [ repeating ];

    // `SkinLayout.isFixedWidth` / `isFixedHeight`: all pieces fixed on both axes make one bitmap
    // drawn top left at its size. A component sized by its art (a header's close button) uses a
    // sprite; one sized by its layout (header 3's 6px block) uses one piece, as a sprite would
    // stretch over the box.
    const fixedSize = rest.length > 0 && rest.every(piece => piece.h === 'fixed' && piece.v === 'fixed');

    if (fixedSize) {
        const textureKey = art({ kind: 'sheet', pieces: rest });

        layers.push(artSized
            ? { kind: 'sprite', textureKey }
            : { kind: 'composite', pieces: [ { textureKey, left: 0, top: 0, width, height } ] });
    } else if (artSized && rest.length === 1 && !tiled.length && ((state.pieces.length === 1) || coversSkin(rest[0], state))) {
        // One piece in an art-sized component (a bubble's pointer): the box is the piece. Not one of
        // several that does not cover the skin, as a sprite fills the box (an illumina middle
        // button's 1px `button_etch_center` covered the whole face); that is placed like the rest.
        layers.push({ kind: 'sprite', textureKey: art({ kind: 'piece', piece: rest[0] }) });
    } else if (rest.length === 1 && rest[0].h === 'strech' && rest[0].v === 'strech' && coversSkin(rest[0], state)) {
        layers.push({ kind: 'sprite', textureKey: art({ kind: 'piece', piece: rest[0] }) });
    } else if (rest.length) {
        const grid = skinNineSlice(rest, width, height, skinGrid(state));
        // Edges taking the whole skin leave no centre to stretch (a scrollbar track, 17 fixed
        // across), and an empty centre column draws nothing like Flash, so its pieces are placed
        // exactly.
        const insets = grid && grid[0] + grid[2] < width && grid[1] + grid[3] < height ? grid : undefined;

        if (insets) {
            layers.push({ kind: 'nineSlice', textureKey: art({ kind: 'sheet', pieces: rest }), leftWidth: insets[0], topHeight: insets[1], rightWidth: insets[2], bottomHeight: insets[3] });
        } else {
            layers.push({ kind: 'composite', pieces: rest.map(piece => compositePiece(piece, art({ kind: 'piece', piece }, piece.name), width, height)) });
        }
    }

    for (const piece of tiled) {
        const at = skinPieceNaturalRect(piece, width, height);
        const textureKey = art({ kind: 'piece', piece }, piece.name);

        // A tile over the whole skin (a header's `header_center`) fills its box: with insets and no
        // size, a tiling leaf lays out at its texture's size.
        if (at.x === 0 && at.y === 0 && at.width === width && at.height === height) {
            layers.push({ kind: 'tile', textureKey });

            continue;
        }

        layers.push({
            kind: 'tile',
            textureKey,
            ...(piece.h === 'tiled' ? { left: at.x, right: width - (at.x + at.width) } : { left: at.x, width: at.width }),
            ...(piece.v === 'tiled' ? { top: at.y, bottom: height - (at.y + at.height) } : { top: at.y }),
        });
    }

    return layers;
};

/**
 * The group's own layer where it is one (sprite, nine-slice, full tile), else a composite of every
 * piece placed by its scale mode, never a nine-slice stretched into a composite.
 */
export const skinSlotLayer = (pieces: readonly SkinPiece[], state: SkinStateGeometry, artSized: boolean, art: SkinArtKey): BackgroundLayerConfig | undefined => {
    const layers = skinGroupLayers(pieces, state, artSized, art);

    if (layers.length <= 1) return layers[0];

    return { kind: 'composite', pieces: pieces.map(piece => compositePiece(piece, art({ kind: 'piece', piece }, piece.name), state.width, state.height)) };
};
