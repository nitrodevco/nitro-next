import { ILLUMINA_THEME_WIRED_STYLES } from './IlluminaThemeWiredStyles';
import { ILLUMINA_WIRED_STYLE } from './IlluminaWiredStyle';
import { UBUNTU_WIRED_STYLE } from './UbuntuWiredStyle';
import { VOLTER_BLUE_WIRED_STYLE } from './VolterBlueWiredStyle';
import { VOLTER_GREEN_WIRED_STYLE } from './VolterGreenWiredStyle';
import { VOLTER_WIRED_STYLE } from './VolterWiredStyle';
import { VOLTER_YELLOW_WIRED_STYLE } from './VolterYellowWiredStyle';
import { WiredStyle, WiredStyleName } from './WiredStyle';

/** What the account's preference may name, in the settings tab's order. Without one, or with any other, the default is used. */
export const WIRED_STYLE_OPTIONS = [ 'illumina', 'dark illumina', 'midnight illumina', 'twilight illumina', 'forest illumina', 'rose illumina', 'frost illumina', 'crimson illumina' ] as const satisfies readonly WiredStyleName[];

export const WIRED_STYLES: Readonly<Record<WiredStyleName, WiredStyle>> = {
    volter: VOLTER_WIRED_STYLE,
    illumina: ILLUMINA_WIRED_STYLE,
    ...ILLUMINA_THEME_WIRED_STYLES,
    volter_yellow: VOLTER_YELLOW_WIRED_STYLE,
    volter_blue: VOLTER_BLUE_WIRED_STYLE,
    volter_green: VOLTER_GREEN_WIRED_STYLE,
    ubuntu: UBUNTU_WIRED_STYLE,
};

/** December, and January up to the 6th, in UTC. */
export const isWiredHolidays = (date: Date = new Date()): boolean => (date.getUTCMonth() === 11) || ((date.getUTCMonth() === 0) && (date.getUTCDate() <= 6));

export const defaultWiredStyleName = (date?: Date): WiredStyleName => (isWiredHolidays(date) ? 'holidays illumina' : 'midnight illumina');

/** The preference as it is kept: a name that is not offered is the default, `''`. */
export const knownWiredStyleName = (name: string): string => (WIRED_STYLE_OPTIONS.some(option => option === name) ? name : '');

export const getPreferredWiredStyle = (preference: string): WiredStyle => WIRED_STYLES[(knownWiredStyleName(preference) || defaultWiredStyleName()) as WiredStyleName];

/** The bitmaps the window manager ships per style (`<prefix><name>`). */
const PICTURE_NAMES: readonly string[] = [
    'furni_picks_1',
    'furni_picks_2',
    'move_0',
    'move_1',
    'move_2',
    'move_3',
    'move_4',
    'move_5',
    'move_6',
    'move_7',
    'move_diag',
    'move_rnd',
    'move_vrt',
    'rotate_ccw',
    'rotate_cw',
];

/** The ones every coloured theme has of its own. */
const THEME_PICTURE_NAMES: readonly string[] = [ 'delay_precise', 'delay_standard', 'enlarge_image', 'message_editor_popout', 'reduce_image' ];

const STYLE_ASSETS: ReadonlySet<string> = new Set([
    ...[ 'wired_styles_illumina_', 'wired_styles_dark_illumina_', 'wired_styles_volter_' ].flatMap(prefix => PICTURE_NAMES.map(name => `${prefix}${name}`)),
    ...Object.values(ILLUMINA_THEME_WIRED_STYLES).flatMap(style => THEME_PICTURE_NAMES.map(name => `${style.assetPrefixes[0]}${name}`)),
]);

/**
 * The style's own bitmap when the window manager has one, otherwise the shared `wired_<name>`
 * (`wired_add`, `wired_remove`, `wired_reference`, `wired_reduce_image`, `wired_enlarge_image`). The
 * result is the bitmap's name in the window manager's library, without the extension, so its
 * `LayoutImage` path is `habbo-window-manager-com/<result>.png`.
 */
export const resolveWiredAssetName = (style: WiredStyle, name: string): string => {
    const prefix = style.assetPrefixes.find(candidate => STYLE_ASSETS.has(candidate + name));

    return `${prefix ?? 'wired_'}${name}`;
};
