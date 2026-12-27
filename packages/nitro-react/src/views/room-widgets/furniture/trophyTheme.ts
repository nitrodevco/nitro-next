/**
 * The trophy's gold, silver and bronze themes: the plaque's art and its title bar colour. The
 * colours are `0xAARRGGBB`, since `title_bg` fills with the alpha too.
 */
export const TROPHY_THEMES = [
    { background: 'habbo-room-ui-com/trophy_bg_gold.png', header: 0xffecc547 },
    { background: 'habbo-room-ui-com/trophy_bg_silver.png', header: 0xffc9bdcc },
    { background: 'habbo-room-ui-com/trophy_bg_bronze.png', header: 0xffb87834 },
];

/** Gold outside 0-2. */
export const getTrophyTheme = (theme: number) => TROPHY_THEMES[theme] ?? TROPHY_THEMES[0];

export const getTrophyHeaderColor = (theme: number) => getTrophyTheme(theme).header;
