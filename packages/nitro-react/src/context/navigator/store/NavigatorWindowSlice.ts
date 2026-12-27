import { StateCreator } from 'zustand';

/** The window's place and size. */
export interface NavigatorWindowGeometry {
    x: number;
    y: number;
    width: number;
    height: number;
}

/**
 * What was last sent, and when. The flag is named as if the left pane were hidden but holds whether
 * it is visible, which is what goes to the server (as in Flash).
 */
export interface NavigatorSentWindowPreferences extends NavigatorWindowGeometry {
    leftPaneVisible: boolean;
    sentAt: number;
}

/** The navigator window: the server's preferences for it, where it is now, and what was last sent back. */
type State = {
    /* From `NewNavigatorPreferencesMessage`. */
    preferences: { windowX: number; windowY: number; windowWidth: number; windowHeight: number; resultsMode: number } | undefined;
    leftPaneHidden: boolean;
    /** Written by the window while it is up, read by the preference sync. */
    windowGeometry: NavigatorWindowGeometry | undefined;
    /** `undefined` until the window has been created. */
    sentWindowPreferences: NavigatorSentWindowPreferences | undefined;
    /** The window opened at a theme's first place, not the server's: that is not sent until the player moves it. */
    windowPlacedByTheme: boolean;
};

type Actions = {
    setPreferences: (preferences: { windowX: number; windowY: number; windowWidth: number; windowHeight: number; resultsMode: number }) => void;
    setLeftPaneHidden: (leftPaneHidden: boolean) => void;
    setWindowGeometry: (geometry: Partial<NavigatorWindowGeometry>) => void;
    setSentWindowPreferences: (preferences: NavigatorSentWindowPreferences) => void;
    setWindowPlacedByTheme: (windowPlacedByTheme: boolean) => void;
};

export const NavigatorWindowSliceInitialState: State = {
    preferences: undefined,
    // A new window hides the left pane; the preferences show it again.
    leftPaneHidden: true,
    windowGeometry: undefined,
    sentWindowPreferences: undefined,
    windowPlacedByTheme: false,
};

export type NavigatorWindowSlice = State & Actions;

export const createNavigatorWindowSlice: StateCreator<NavigatorWindowSlice, [], [], NavigatorWindowSlice> = set => ({
    ...NavigatorWindowSliceInitialState,
    setPreferences: preferences => set({ preferences }),
    setLeftPaneHidden: leftPaneHidden => set({ leftPaneHidden }),
    setWindowGeometry: geometry => set((x) => {
        const current = x.windowGeometry ?? { x: 0, y: 0, width: 0, height: 0 };
        const next = { ...current, ...geometry };

        // The window reports its size on every layout pass; an unchanged one writes nothing.
        if (x.windowGeometry && (next.x === current.x) && (next.y === current.y) && (next.width === current.width) && (next.height === current.height)) return x;

        return { windowGeometry: next };
    }),
    setSentWindowPreferences: sentWindowPreferences => set({ sentWindowPreferences }),
    setWindowPlacedByTheme: windowPlacedByTheme => set({ windowPlacedByTheme }),
});
