import { IGuildBadgeSettings, IGuildEditorData } from '@nitrodevco/nitro-packets';

/**
 * One badge layer of the editor (`BadgeLayerOptions`). A badge is five of them: layer 0 the base
 * shape, layers 1-4 the symbols over it. `partIndex` and `colorIndex` point into `GuildEditorData`;
 * -1 is nothing picked, which is how an empty layer is sent.
 */
export interface BadgeLayerOptions {
    layerIndex: number;
    partIndex: number;
    colorIndex: number;
    gridX: number;
    gridY: number;
}

/** The editor always has these five. */
export const BADGE_LAYER_COUNT = 5;

/** The one layer whose part comes from `baseParts` and which has no position. */
export const BADGE_BASE_LAYER_INDEX = 0;

/** The size of the badge and of every part composite. */
export const BADGE_IMAGE_WIDTH = 39;
export const BADGE_IMAGE_HEIGHT = 39;

/** One cell of the 3x3 position grid, in badge pixels. */
export const BADGE_CELL_WIDTH = 13;
export const BADGE_CELL_HEIGHT = 13;

/** One cell of the position picker's own grid art. */
export const BADGE_POSITION_CELL = 14;

export const createBadgeLayerOptions = (layerIndex: number): BadgeLayerOptions => ({
    layerIndex,
    partIndex: -1,
    colorIndex: -1,
    gridX: -1,
    gridY: -1,
});

export const badgeLayerFromPosition = (options: BadgeLayerOptions, position: number): BadgeLayerOptions => ({
    ...options,
    gridX: Math.floor(position % 3),
    gridY: Math.floor(position / 3),
});

export const badgeLayerPosition = (options: BadgeLayerOptions): number => (options.gridY * 3) + options.gridX;

/** The server's part id for a layer, or -1 while it has none. */
export const badgeLayerPartId = (options: BadgeLayerOptions, editorData: IGuildEditorData | undefined): number => {
    if (!editorData || (options.partIndex < 0)) return -1;

    const parts = (options.layerIndex === BADGE_BASE_LAYER_INDEX) ? editorData.baseParts : editorData.layerParts;

    return (options.partIndex >= parts.length) ? -1 : parts[options.partIndex].id;
};

export const badgeLayerColorId = (options: BadgeLayerOptions, editorData: IGuildEditorData | undefined): number => {
    if (!editorData || (options.colorIndex < 0) || (options.colorIndex >= editorData.badgeColors.length)) return -1;

    return editorData.badgeColors[options.colorIndex].id;
};

/**
 * The flat `partId, colorId, position` triples the create and update composers send. A layer with no
 * part, or whose colour is not one the editor offers, is left out entirely.
 */
export const badgeSettingsFromLayers = (layers: BadgeLayerOptions[], editorData: IGuildEditorData | undefined): number[] => {
    const settings: number[] = [];

    for (const layer of layers) {
        const partId = badgeLayerPartId(layer, editorData);

        if (partId < 0) continue;

        const colorId = badgeLayerColorId(layer, editorData);

        if (colorId < 0) continue;

        settings.push(partId, colorId, badgeLayerPosition(layer));
    }

    return settings;
};

/**
 * One layer read back from the server's badge. A layer the badge does not reach keeps its empty
 * options with `colorIndex` 0, as in Flash.
 */
export const badgeLayersFromSettings = (badgeSettings: IGuildBadgeSettings[], editorData: IGuildEditorData | undefined): BadgeLayerOptions[] =>
    Array.from({ length: BADGE_LAYER_COUNT }, (unused, layerIndex) => {
        const setting = badgeSettings[layerIndex];
        const empty: BadgeLayerOptions = { ...createBadgeLayerOptions(layerIndex), colorIndex: 0 };

        if (!setting || !editorData) return empty;

        const parts = (layerIndex === BADGE_BASE_LAYER_INDEX) ? editorData.baseParts : editorData.layerParts;
        const colorIndex = editorData.badgeColors.findIndex(color => color.id === setting.colorId);
        const partIndex = parts.findIndex(part => part.id === setting.partId);

        return {
            ...badgeLayerFromPosition(empty, setting.position),
            colorIndex: (colorIndex < 0) ? 0 : colorIndex,
            partIndex: (partIndex < 0) ? -1 : partIndex,
        };
    });

/** The colour of the last layer that draws, which a new group's primary guild colour is matched against. */
export const badgePrimaryColorIndex = (layers: BadgeLayerOptions[], editorData: IGuildEditorData | undefined): number => {
    let index = 0;

    for (const layer of layers) {
        if ((badgeLayerPartId(layer, editorData) < 0) || (badgeLayerColorId(layer, editorData) < 0)) continue;

        index = layer.colorIndex;
    }

    return index;
};

export const badgeSecondaryColorIndex = (layers: BadgeLayerOptions[]): number => layers[BADGE_BASE_LAYER_INDEX]?.colorIndex ?? 0;

/**
 * Where a part's bitmap sits in the 39x39 badge for a layer's grid cell: centred on the cell, then
 * pushed back inside the badge.
 */
export const badgePartOffset = (options: BadgeLayerOptions, partWidth: number, partHeight: number): { x: number; y: number } => {
    let x = (BADGE_CELL_WIDTH * options.gridX) + (BADGE_CELL_WIDTH / 2) - (partWidth / 2);
    let y = (BADGE_CELL_HEIGHT * options.gridY) + (BADGE_CELL_HEIGHT / 2) - (partHeight / 2);

    if (x < 0) x = 0;
    if ((x + partWidth) > BADGE_IMAGE_WIDTH) x = BADGE_IMAGE_WIDTH - partWidth;
    if (y < 0) y = 0;
    if ((y + partHeight) > BADGE_IMAGE_HEIGHT) y = BADGE_IMAGE_HEIGHT - partHeight;

    return { x: Math.floor(x), y: Math.floor(y) };
};

/**
 * The part's bitmap and its mask, under `image.library.badgepart.url`, whose doubled slashes are
 * collapsed. A part with no mask file has none.
 */
export const badgePartImageUrls = (baseUrl: string, fileName: string, maskFileName: string): { image: string; mask: string | undefined } => {
    const strip = (name: string): string => name.replace('.gif', '').replace('.png', '');
    const partUrl = (name: string): string => `${baseUrl.replace(/([^:/])\/{2,}/g, '$1/')}badgepart_${name}.png`;
    const mask = strip(maskFileName);

    return {
        image: partUrl(strip(fileName)),
        mask: mask.length ? partUrl(mask) : undefined,
    };
};
