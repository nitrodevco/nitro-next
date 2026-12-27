/**
 * The loaded habbicon assets (`HabbiconAssetManager`);
 * `commands/habbicons/habbiconCommands.loadHabbiconAssets` loads them.
 *
 * Flash cuts a preview out of the sheet the first time it is asked for; here every preview, and the
 * dimmed copy for a habbicon the user neither owns nor can claim, is cut once the sheet is in. The
 * animations go to the renderer's `HabbiconAssetManager`, which the room's habbicon bubbles read.
 *
 * Not ported: the half-size previews.
 */
import type { Texture } from 'pixi.js';
import { StateCreator } from 'zustand';

export type HabbiconAssetsLoadState = 'idle' | 'loading' | 'loaded' | 'failed';

export interface HabbiconAssets {
    nameKeys: Record<number, string>;
    previews: Record<number, Texture>;
    lockedPreviews: Record<number, Texture>;
    collectionIcons: Record<number, Texture>;
    /** Each set's icon in a 2 px white outline, for the chat bar's habbicon button. */
    outlinedCollectionIcons: Record<number, Texture>;
    /**
     * Which way each habbicon faces: -1 left, 1 right, 0 either. The messenger's chat bubbles mirror
     * a habbicon facing away from their side.
     */
    directions: Record<number, number>;
}

type State = HabbiconAssets & {
    assetRoot: string;
    assetsLoadState: HabbiconAssetsLoadState;
};

type Actions = {
    /** A new root drops what was loaded from the old one. */
    startHabbiconAssetsLoad: (assetRoot: string) => void;
    setHabbiconAssets: (assetRoot: string, assets: HabbiconAssets) => void;
    failHabbiconAssetsLoad: (assetRoot: string) => void;
};

export const HabbiconAssetsSliceInitialState: State = {
    assetRoot: '',
    assetsLoadState: 'idle',
    nameKeys: {},
    previews: {},
    lockedPreviews: {},
    collectionIcons: {},
    outlinedCollectionIcons: {},
    directions: {},
};

export type HabbiconAssetsSlice = State & Actions;

export const createHabbiconAssetsSlice: StateCreator<HabbiconAssetsSlice, [], [], HabbiconAssetsSlice> = set => ({
    ...HabbiconAssetsSliceInitialState,
    startHabbiconAssetsLoad: assetRoot => set({ ...HabbiconAssetsSliceInitialState, assetRoot, assetsLoadState: 'loading' }),
    // A load for a root that has been replaced since is dropped.
    setHabbiconAssets: (assetRoot, assets) => set(x => ((x.assetRoot === assetRoot) ? { ...assets, assetsLoadState: 'loaded' } : x)),
    failHabbiconAssetsLoad: assetRoot => set(x => ((x.assetRoot === assetRoot) ? { assetsLoadState: 'failed' } : x)),
});
