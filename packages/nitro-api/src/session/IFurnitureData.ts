import { FurnitureSpecialType, FurnitureTypeEnum } from './enum';

export interface IFurnitureData {
    readonly type: FurnitureTypeEnum;
    readonly id: number;
    readonly fullName: string;
    readonly className: string;
    readonly category: string;
    /** The name shown: the active `:lang` language's furnidata name when it gives one (`translatedName`), else `originalName`. */
    readonly localizedName: string;
    /** Build 136's `FurnitureData.localizedName2`: the furnidata's own name, which the catalogue, inventory and wired searches also match. */
    readonly originalName: string;
    /** Build 136's `FurnitureData._product`: the name the active `:lang` language's furnidata gives the class, when it gives one. */
    readonly translatedName?: string;
    /**
     * Build 136's `FurnitureData.obf_ai2`: the language `localizedName` is in - the active `:lang`
     * language's code for a translated name, or for every name while that language's furnidata is
     * the one loaded - else undefined. A Turkish (`tr`) name is searched in Turkish case.
     */
    readonly nameLanguage?: string;
    readonly description: string;
    readonly revision: number;
    readonly tileSizeX: number;
    readonly tileSizeY: number;
    readonly tileSizeZ: number;
    readonly colors: number[];
    readonly hasIndexedColor: boolean;
    readonly colorIndex: number;
    readonly adUrl: string;
    readonly purchaseOfferId: number;
    readonly purchaseCouldBeUsedForBuyout: boolean;
    readonly rentOfferId: number;
    readonly rentCouldBeUsedForBuyout: boolean;
    readonly availableForBuildersClub: boolean;
    /** Furnidata `bcofferid`: the Builders Club catalogue's offer of it, which its search and the infostand's place more button place (-1 for none). */
    readonly bcOfferId: number;
    readonly customParams: string;
    readonly specialType: FurnitureSpecialType;
    readonly canStandOn: boolean;
    readonly canSitOn: boolean;
    readonly canLayOn: boolean;
    /** Furnidata `canputstuffon`: the inventory's tiles-or-rugs filter asks for it (`isTilesOrRugs`). */
    readonly canPutStuffOn: boolean;
    /** Furnidata `height`: the furni's own height in tiles, which the tiles-or-rugs filter caps at 0.2. */
    readonly height: number;
    readonly excludeDynamic: boolean;
    readonly furniLine: string;
    readonly environment: string;
    readonly rare: boolean;
    /** Furnidata `tradeable`: `AddEditContractElement.validate` refuses a furni type that cannot be traded. */
    readonly tradeable: boolean;
    /** Furnidata `recyclable`: the catalogue's product view marks a furni the recycler refuses (`updateAvailabilityIndicators`). */
    readonly recyclable: boolean;
    /** Furnidata `canrelink` (build 116, floor items): a teleport its owner may link to another of theirs - the infostand's `relink` button. */
    readonly canRelink: boolean;
    readonly isExternalImage: boolean;
}
