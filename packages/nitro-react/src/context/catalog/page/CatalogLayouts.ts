/**
 * The catalogue page layouts and the widgets each one gets (`CatalogPage`).
 *
 * - A layout is built from the asset `layout_<code>`, except where the manifest points a code at
 *   another (`CATALOG_LAYOUT_ALIASES`; `frontpage4` uses `layout_frontpage_featured`). A code with
 *   no asset builds no window and the page area stays empty, as in Flash.
 * - `CATALOG_LAYOUT_WIDGETS` lists each layout's elements named as a `CatalogWidgetEnum` value, in
 *   depth-first order, which is also the order the widgets initialise and subscribe in.
 * - Every page also gets `LocalizationCatalogWidget`, here through `PageLocalization`.
 *
 * `drift/catalog_layouts.py` holds both tables to the layout XML and the manifest of
 * `habbo-catalog-com`.
 */
import { CatalogWidgetEnum as W, CatalogWidgetId } from './CatalogWidgetEnum';

export const CATALOG_LAYOUT_WIDGETS = {
    badge_display: [ W.PRODUCT_VIEW, W.SPECIAL_INFO, W.PURCHASE, W.ITEM_GRID, W.LIMITED_ITEM, W.USER_BADGE_SELECTOR ],
    builders_club_addons: [ W.BUILDER_ADDONS ],
    builders_club_frontpage: [ W.BUILDER_SUBSCRIPTION ],
    builders_club_loyalty: [ W.BUILDER_LOYALTY ],
    club_buy: [ W.CLUB_BUY ],
    club_gifts: [ W.CLUB_GIFTS ],
    default_3x3: [ W.PRODUCT_VIEW, W.ITEM_GRID, W.COLOUR_GRID, W.PURCHASE, W.ACTIVITY_POINT_DISPLAY, W.SPECIAL_INFO, W.LIMITED_ITEM, W.SOLD_LIMITED_ITEMS, W.SPINNER, W.TOTAL_PRICE, W.BUILDER ],
    frontpage4: [ W.REDEEM_ITEM_CODE ],
    frontpage_featured: [ W.FEATURED_ITEMS, W.REDEEM_ITEM_CODE ],
    guild_custom_furni: [ W.ITEM_GRID, W.PRODUCT_VIEW, W.GUILD_SELECTOR, W.SPECIAL_INFO, W.ACTIVITY_POINT_DISPLAY, W.GUILD_BADGE_VIEW, W.PURCHASE ],
    guild_forum: [ W.FIRST_PRODUCT_AUTO_SELECTOR, W.SIMPLE_PRICE, W.GUILD_BADGE_VIEW, W.GUILD_FORUM_SELECTOR, W.WARNING, W.PURCHASE ],
    guild_frontpage: [ W.BUY_GUILD ],
    info_duckets: [],
    info_loyalty: [],
    info_rentables: [],
    loyalty_vip_buy: [ W.LOYALTY_VIP_BUY ],
    marketplace: [ W.MARKET_PLACE ],
    marketplace_own_items: [ W.MARKET_PLACE_OWN_ITEMS ],
    // The private marketplace page of Habbo's JavaScript client, whose one container is a widget
    // only it creates.
    marketplace_private: [ W.MARKET_PLACE_PRIVATE ],
    monkey: [],
    petcustomization: [ W.ITEM_GRID, W.PET_PREVIEW, W.PURCHASE ],
    pets: [ W.PETS, W.ADDON_BADGE_VIEW, W.COLOUR_GRID, W.PURCHASE, W.NEW_PETS, W.COLOUR_GRID, W.PURCHASE, W.ADDON_BADGE_VIEW ],
    pets2: [],
    pets3: [],
    recolorable_furniture: [ W.PRODUCT_VIEW, W.ITEM_GRID, W.RECOLORABLE_FURNITURE, W.BUILDER ],
    recycler: [ W.RECYCLER ],
    recycler_info: [],
    recycler_prizes: [ W.SPECIAL_INFO, W.RECYCLER_PRIZES ],
    roomads: [ W.ROOMADS, W.PURCHASE ],
    single_bundle: [ W.BUNDLE_GRID_SCROLL, W.ADDON_BADGE_VIEW, W.SIMPLE_PRICE, W.PURCHASE ],
    soundmachine: [ W.ITEM_GRID, W.SONG_DISK_PRODUCT_VIEW, W.SPECIAL_INFO, W.PURCHASE ],
    spaces_new: [ W.PRODUCT_VIEW, W.ROOM_PREVIEW, W.ACTIVITY_POINT_DISPLAY, W.SPACES_NEW, W.PURCHASE ],
    trophies: [ W.TROPHY, W.COLOUR_GRID, W.TEXT_INPUT, W.PURCHASE ],
    vip_buy: [ W.VIP_BUY ],
} as const satisfies Record<string, readonly CatalogWidgetId[]>;

/** A layout the client ships: the `<name>` of an asset `layout_<name>`. */
export type CatalogLayoutName = keyof typeof CATALOG_LAYOUT_WIDGETS;

/** The manifest's `ref` assets: a layout code built from another code's layout. */
export const CATALOG_LAYOUT_ALIASES: Readonly<Record<string, CatalogLayoutName>> = {
    niko: 'monkey',
    bots: 'default_3x3',
    default_3x3_extrainfo: 'default_3x3',
    pixeleffects: 'default_3x3',
    default_3x3_color_grouping: 'default_3x3',
    sold_ltd_items: 'default_3x3',
};

const isCatalogLayoutName = (name: string): name is CatalogLayoutName => Object.hasOwn(CATALOG_LAYOUT_WIDGETS, name);

export const resolveCatalogLayout = (layoutCode: string): CatalogLayoutName | undefined => {
    const code = (layoutCode === 'frontpage4') ? 'frontpage_featured' : layoutCode;
    const name = CATALOG_LAYOUT_ALIASES[code] ?? code;

    return isCatalogLayoutName(name) ? name : undefined;
};
