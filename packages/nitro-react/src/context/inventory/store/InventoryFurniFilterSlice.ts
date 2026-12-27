/**
 * What the furni page's search box and dropmenus choose, and the predicates that filter and order
 * the grid (`FurniView`).
 *
 * A group has to pass all of:
 * - the main filter (`filter.options`): everything, floor items, wall items or the room layout
 *   papers;
 * - the type filter (`placement.options`), whose options depend on the main one, so changing the
 *   main filter keeps the type only where the new list still has it;
 * - the text in the `filter` box, matched case-insensitively against the group's name, description,
 *   chest name and the furni's original name, with a Turkish name matched in Turkish case.
 *
 * The option ids are Flash's and name their own texts: `inventory.furni.filter.main.<id>` and
 * `inventory.furni.filter.type.<id>`.
 *
 * A third dropmenu, `sort.options`, orders what passed: the model's own order (`classic`), or by
 * when the group was made, how many items it holds or its name, with unseen items first in every
 * order but the model's. Its ids name `inventory.sort.<id>`.
 */
import { IFurnitureData } from '@nitrodevco/nitro-api';
import { StateCreator } from 'zustand';

import { isTurkishName, searchLowerCase } from '#base/utils/furnitureNames';

import { INVENTORY_FURNI_CATEGORY_FLOOR, INVENTORY_FURNI_CATEGORY_LANDSCAPE, INVENTORY_FURNI_CATEGORY_WALLPAPER, InventoryFurniGroup, isInventoryFurniGroupWallItem, isRoomLayoutCategory, peekInventoryFurni } from './InventoryFurniGroup';

/** In the order the dropmenu lists them. */
export const INVENTORY_FURNI_MAIN_FILTERS = [ 'all', 'floor_items', 'wall_items', 'room_layout' ] as const;

export type InventoryFurniMainFilter = typeof INVENTORY_FURNI_MAIN_FILTERS[number];

/** The sort options, in the order the dropmenu lists them, each with its default text. */
export const INVENTORY_FURNI_SORTS = [
    [ 'classic', 'Default order' ],
    [ 'newest', 'Newest' ],
    [ 'oldest', 'Oldest' ],
    [ 'most_owned', 'Most owned' ],
    [ 'least_owned', 'Least owned' ],
    [ 'name_az', 'Name A\u2013Z' ],
    [ 'name_za', 'Name Z\u2013A' ],
] as const;

export type InventoryFurniSort = typeof INVENTORY_FURNI_SORTS[number][0];

/** What the sort reads off a group. */
export type InventoryFurniSortSubject = {
    hasUnseenItems: boolean;
    /** The group's creation counter: the later it was made, the higher. */
    sequence: number;
    itemCount: number;
    name: string;
};

/** For every sort but `classic`, which leaves the model's order alone. */
export const compareInventoryFurniGroups = (sort: InventoryFurniSort, a: InventoryFurniSortSubject, b: InventoryFurniSortSubject): number => {
    const unseen = Number(b.hasUnseenItems) - Number(a.hasUnseenItems);

    if (unseen !== 0) return unseen;

    const byName = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

    switch (sort) {
        case 'newest':
            return b.sequence - a.sequence;
        case 'oldest':
            return a.sequence - b.sequence;
        case 'most_owned':
            return (b.itemCount - a.itemCount) || byName;
        case 'least_owned':
            return (a.itemCount - b.itemCount) || byName;
        case 'name_za':
            return -byName;
        default:
            return byName;
    }
};

/** The type options each main filter offers, in order. */
const TYPE_FILTERS_FLOOR = [ 'any', 'sittable', 'layable', 'tiles_or_rugs', 'ltd', 'wired', 'credit_furni', 'clothes', 'pet_food', 'collectibles', 'tradable', 'non_tradable', 'recyclable' ] as const;
const TYPE_FILTERS_WALL = [ 'any', 'windows', 'dimmers', 'stickies', 'paintings', 'collectibles', 'tradable', 'non_tradable', 'recyclable' ] as const;
const TYPE_FILTERS_ROOM_LAYOUT = [ 'any', 'floors', 'wallpapers', 'landscape' ] as const;

export type InventoryFurniTypeFilter = typeof TYPE_FILTERS_FLOOR[number] | typeof TYPE_FILTERS_WALL[number] | typeof TYPE_FILTERS_ROOM_LAYOUT[number];

export const getInventoryFurniTypeFilters = (main: InventoryFurniMainFilter): readonly InventoryFurniTypeFilter[] => {
    switch (main) {
        case 'wall_items':
            return TYPE_FILTERS_WALL;
        case 'room_layout':
            return TYPE_FILTERS_ROOM_LAYOUT;
        default:
            return TYPE_FILTERS_FLOOR;
    }
};

const CATEGORY_STICKIE = 5;
const CATEGORY_CREDIT_FURNI = 12;
const CATEGORY_CLOTHES = 23;

/** The ceiling a rug's own height has to stay under. */
const TILES_OR_RUGS_MAX_HEIGHT = 0.2;

/** What a predicate needs besides the group: its furni data, which only the store outside this slice holds. */
export type InventoryFurniFilterContext = {
    /** The group's furni data, or undefined where the hotel sends none for the type. */
    furniData: IFurnitureData | undefined;
};

const hasCategory = (group: InventoryFurniGroup, ...categories: number[]): boolean => categories.includes(group.category);

const isRoomLayout = (group: InventoryFurniGroup): boolean => isRoomLayoutCategory(group.category);

/** A flat, walk-on, multi-tile floor piece, with two class names carved out by hand. */
const isTilesOrRugs = (furniData: IFurnitureData | undefined): boolean => {
    if (!furniData) return false;

    if (furniData.className.startsWith('tile_walkmagic') || (furniData.className === 'hole')) return false;

    if (!furniData.canPutStuffOn) return false;

    if ((furniData.category === 'rug') || (furniData.category === 'floor')) return true;

    if (furniData.className.startsWith('carpet')) return true;

    return !((furniData.height > TILES_OR_RUGS_MAX_HEIGHT) || !furniData.canStandOn || (furniData.tileSizeX <= 1) || (furniData.tileSizeY <= 1));
};

const passMainFilter = (main: InventoryFurniMainFilter, group: InventoryFurniGroup): boolean => {
    switch (main) {
        case 'floor_items':
            return !isInventoryFurniGroupWallItem(group);
        case 'wall_items':
            return isInventoryFurniGroupWallItem(group) && !isRoomLayout(group);
        case 'room_layout':
            return isRoomLayout(group);
        default:
            return true;
    }
};

/**
 * `collectibles` means NFT furni in Flash, but this client has no NFT inventory, so it matches the
 * class name prefix the wired trade's own filter uses.
 */
const passTypeFilter = (type: InventoryFurniTypeFilter, group: InventoryFurniGroup, { furniData }: InventoryFurniFilterContext): boolean => {
    const className = furniData?.className ?? '';
    const item = peekInventoryFurni(group);

    switch (type) {
        case 'sittable':
            return !!furniData?.canSitOn;
        case 'layable':
            return !!furniData?.canLayOn;
        case 'tiles_or_rugs':
            return isTilesOrRugs(furniData);
        case 'ltd':
            return (item?.stuffData.uniqueNumber ?? 0) > 0;
        case 'wired':
            return !!furniData && (className.startsWith('wf_') || furniData.category.startsWith('wired_'));
        case 'credit_furni':
            return hasCategory(group, CATEGORY_CREDIT_FURNI) || className.startsWith('CF_');
        case 'clothes':
            return hasCategory(group, CATEGORY_CLOTHES);
        case 'pet_food':
            return !!furniData && (className.startsWith('petfood') || (furniData.furniLine === 'pet_food'));
        case 'collectibles':
            return className.startsWith('nft_');
        case 'tradable':
            return !!furniData?.tradeable;
        case 'non_tradable':
            return !!furniData && !furniData.tradeable;
        case 'recyclable':
            return !!item?.recyclable;
        case 'windows':
            return !!furniData && (className.startsWith('window_') || (furniData.furniLine === 'windows') || (furniData.category === 'window'));
        case 'dimmers':
            return !!furniData && (className.startsWith('dimmer_') || (furniData.category === 'dimmer') || (furniData.furniLine === 'dimmers'));
        case 'stickies':
            return hasCategory(group, CATEGORY_STICKIE);
        case 'paintings':
            return className.startsWith('diamond_painting');
        case 'floors':
            return hasCategory(group, INVENTORY_FURNI_CATEGORY_FLOOR);
        case 'wallpapers':
            return hasCategory(group, INVENTORY_FURNI_CATEGORY_WALLPAPER);
        case 'landscape':
            return hasCategory(group, INVENTORY_FURNI_CATEGORY_LANDSCAPE);
        default:
            return true;
    }
};

/**
 * The name, lower-cased in its own language's case against the needle in that case, else the
 * description, the chest name or the furni's original name.
 */
const passTextFilter = (text: string, { name, nameLanguage, description, chestName, furniData }: InventoryFurniFilterSubject): boolean => {
    if (!text) return true;

    const needle = text.toLowerCase();
    const nameNeedle = isTurkishName(nameLanguage) ? searchLowerCase(text, nameLanguage) : needle;

    if (searchLowerCase(name, nameLanguage).includes(nameNeedle) || description.toLowerCase().includes(needle) || chestName.toLowerCase().includes(needle)) return true;

    return !!furniData?.originalName.toLowerCase().includes(needle);
};

/** What a group is matched with - the texts the grid compares, worked out by the caller that has the localization. */
export interface InventoryFurniFilterSubject extends InventoryFurniFilterContext {
    group: InventoryFurniGroup;
    name: string;
    /** The language the name is in, when the active language has it. */
    nameLanguage: string | undefined;
    description: string;
    chestName: string;
}

/** Without the rented and wired-trade filters, which their callers apply. */
export const passInventoryFurniFilter = (main: InventoryFurniMainFilter, type: InventoryFurniTypeFilter, text: string, subject: InventoryFurniFilterSubject): boolean => {
    if (!passMainFilter(main, subject.group)) return false;

    if (!passTypeFilter(type, subject.group, subject)) return false;

    return passTextFilter(text, subject);
};

type State = {
    furniFilterMain: InventoryFurniMainFilter;
    furniFilterType: InventoryFurniTypeFilter;
    /** The `filter` box's text; `clear_filter_button` shows while it has any. */
    furniFilterText: string;
    /** How the passed groups are ordered. */
    furniSort: InventoryFurniSort;
};

type Actions = {
    /** The type filter is kept only where the new main filter still offers it. */
    setFurniFilterMain: (main: InventoryFurniMainFilter) => void;
    setFurniFilterType: (type: InventoryFurniTypeFilter) => void;
    setFurniFilterText: (text: string) => void;
    setFurniSort: (sort: InventoryFurniSort) => void;
    /** Everything back to `all` / `any` / no text; the sort is left as chosen. */
    resetFurniFilters: () => void;
};

export const InventoryFurniFilterSliceInitialState: State = {
    furniFilterMain: 'all',
    furniFilterType: 'any',
    furniFilterText: '',
    furniSort: 'classic',
};

export type InventoryFurniFilterSlice = State & Actions;

export const createInventoryFurniFilterSlice: StateCreator<InventoryFurniFilterSlice, [], [], InventoryFurniFilterSlice> = set => ({
    ...InventoryFurniFilterSliceInitialState,
    setFurniFilterMain: furniFilterMain => set((x) => {
        // A type the new main filter does not offer falls back to `any`.
        const available = getInventoryFurniTypeFilters(furniFilterMain);

        return { furniFilterMain, furniFilterType: available.includes(x.furniFilterType) ? x.furniFilterType : 'any' };
    }),
    setFurniFilterType: furniFilterType => set({ furniFilterType }),
    setFurniFilterText: furniFilterText => set({ furniFilterText }),
    setFurniSort: furniSort => set({ furniSort }),
    resetFurniFilters: () => set({ furniFilterMain: 'all', furniFilterType: 'any', furniFilterText: '' }),
});
