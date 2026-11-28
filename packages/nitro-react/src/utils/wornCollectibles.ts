/**
 * The lines of the user infostand's `worn_collectibles` text - the list
 * `InfoStandUserView.updateBadges2` of Habbo's build 116 builds from a user's collectibles
 * (`UserData.collectibles`, `null` for a blocked user or while the server has not said).
 *
 * The NFT avatar comes first, as `<label> #<id>`, when it has an id. Then each entry with a serial
 * above zero whose figure set a `figure_purchasable_set` furni names in its custom params (a
 * comma-separated list of set ids, each trimmed): `<furni name> #<serial>`, with `/<series size>`
 * after it when the size is above zero. Entries are told apart by the name and serial alone, so a
 * second one of the same pair is dropped whatever its size; one no furni names is skipped.
 *
 * Pure: the furni table comes in as the system store holds it. Flash takes the first matching
 * furni in furnidata order; the table is keyed by id, so here it is the lowest id that matches.
 */
import { FurnitureSpecialType, IAvatarCollectibles, IFurnitureData } from '@nitrodevco/nitro-api';

export const wornCollectibleLines = (collectibles: IAvatarCollectibles | null | undefined, nftAvatarLabel: string, floorItems: Record<number, IFurnitureData>): string[] => {
    const lines: string[] = [];

    if (!collectibles) return lines;

    if (collectibles.nftAvatarId !== '') lines.push(`${nftAvatarLabel} #${collectibles.nftAvatarId}`);

    const numbered = collectibles.items.filter(item => item.serialNumber > 0);

    if (!numbered.length) return lines;

    // `getFloorItemsDataByCategory(FurniCategory.FIGURE_PURCHASABLE_SET)` - the furnidata's special type.
    const clothing = Object.values(floorItems).filter(item => item.specialType === FurnitureSpecialType.FigurePurchasableSet);
    const seen = new Set<string>();

    for (const item of numbered) {
        const setId = String(item.figureSetId);
        const furni = clothing.find(entry => entry.customParams.split(',').some(param => param.trim() === setId));

        if (!furni) continue;

        const line = `${furni.localizedName} #${item.serialNumber}`;

        if (seen.has(line)) continue;

        seen.add(line);
        lines.push((item.seriesSize > 0) ? `${line}/${item.seriesSize}` : line);
    }

    return lines;
};
