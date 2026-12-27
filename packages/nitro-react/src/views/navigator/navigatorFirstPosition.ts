/**
 * Where the navigator opens. Where it was last this session wins. Otherwise it is where the server's
 * preferences say, which for a player who never moved it is the server's own default. So a theme's
 * `frame.overrides.navigator.position` goes over the preferences until the player drags the window.
 */
export const navigatorFirstPosition = (
    opening: { x: number; y: number } | undefined,
    preferences: { windowX: number; windowY: number } | undefined,
    themePosition: { x: number; y: number } | undefined,
    placedByPlayer: boolean,
): { position: { x: number; y: number }; fromTheme: boolean } => {
    if (opening) return { position: { x: opening.x, y: opening.y }, fromTheme: false };

    if (themePosition && !(placedByPlayer && preferences)) return { position: themePosition, fromTheme: true };

    return { position: { x: preferences?.windowX ?? 20, y: preferences?.windowY ?? 20 }, fromTheme: false };
};

const PLACED_KEY_PREFIX = 'nitro:navigator-placed:';

/**
 * Whether this player dragged the navigator in this browser, which makes the server's preferences
 * their own place. Unavailable storage only means the theme's place is used.
 */
export const isNavigatorPlacedByPlayer = (userId: number): boolean => {
    try {
        return (typeof window !== 'undefined') && window.localStorage.getItem(PLACED_KEY_PREFIX + userId) === '1';
    } catch {
        return false;
    }
};

export const setNavigatorPlacedByPlayer = (userId: number): void => {
    try {
        if (typeof window !== 'undefined') window.localStorage.setItem(PLACED_KEY_PREFIX + userId, '1');
    } catch {
        return;
    }
};
