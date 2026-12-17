/**
 * How build 140's sample picker (`UnknownAbstractSectionPreset_9ff764`) shows a trax pack: the colour
 * of its sample buttons, and its furni, the "sound set" item it was sold as, for its name and icon.
 */
import type { IFurnitureData, IProductData } from '@nitrodevco/nitro-api';

import { lightenColor } from './WiredUtil';

/** `unk_82764d`: a colour per pack, in the order the picker lists them (`WIRED_SAMPLE_SETS`). */
const PACK_COLORS = [
    6802640,
    6802640,
    13408512,
    6737049,
    16737894,
    6724044,
    4473924,
    12303291,
    16763955,
    16751103,
    8912896,
    5592405,
    10053171,
    13395507,
    13421670,
    6724095,
    6710835,
    13382451,
    16724787,
    6736896,
    6724095,
    3381555,
    4473924,
    6737151,
    6710886,
    3355443,
    16764006,
    13382604,
    16763904,
    16724736,
    13158,
    16764159,
    6697728,
    0,
    6710886,
    4473924,
    10079334,
    16764006,
    15658734,
    4473924,
    10079436,
    26163,
    4473924,
    4473924,
    3355443,
    3355443,
    7829367,
    3355494,
    4473924,
    16750848,
    16763904,
    4473924,
    15658734,
    10027263,
    6710937,
    3355494,
    16763955,
    16711935,
    13395456,
    52428,
    47872,
    13408512,
    6737151,
    13421670,
    3355392,
    6723942,
    6723840,
    10053171,
    6723840,
    10079283,
    15658734,
    14483456,
    1205191,
    6802640,
];

/** A pack the list does not have. */
const UNKNOWN_PACK_COLOR = 15708416;
/** The chosen button's lift, and the chosen colour of the black pack, which cannot be lightened. */
const SELECTED_LIGHTEN = 1.4;
const SELECTED_BLACK_COLOR = 4473924;

/** The colour of a pack's sample button; `packIndex` is the pack's place in the list, -1 for none. */
export const traxSampleColor = (packIndex: number, selected: boolean): number => {
    const color = PACK_COLORS[packIndex] ?? UNKNOWN_PACK_COLOR;

    if (!selected) return color;

    return (color === 0) ? SELECTED_BLACK_COLOR : lightenColor(color, SELECTED_LIGHTEN);
};

const packItemName = (pack: number): string => `sound_set_${pack}`;

/** `getFloorItemDataByName("sound_set_<pack>")`. */
export const findTraxPackFurni = (floorItems: Readonly<Record<number, IFurnitureData>>, pack: number): IFurnitureData | undefined => Object.values(floorItems).find(item => item.className === packItemName(pack));

const isName = (name: string | undefined): name is string => !!name && (name !== '?');

/** The pack's name in the furnidata, else in the productdata; null when neither has one. */
export const getTraxPackName = (furni: IFurnitureData | undefined, productData: Readonly<Record<string, IProductData>>, pack: number): string | null => {
    const name = [ furni?.localizedName, productData[`A0 ${packItemName(pack)}`]?.name ].find(isName);

    return name ?? null;
};
