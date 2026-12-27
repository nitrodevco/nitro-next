/**
 * The furni and user choosers' lists while their window is open; `undefined` is a closed chooser.
 * Kept per room. Beside them, the furni area menu (which also lists the room's users, pets and
 * bots), and which chooser has the row under the pointer whose object the room tints.
 */
import { RoomObjectCategoryEnum } from '@nitrodevco/nitro-api';
import { StateCreator } from 'zustand';

/** One row of a chooser: an object of the room, its name, owner and user type. */
export interface ChooserItem {
    id: number;
    category: RoomObjectCategoryEnum;
    name: string;
    /** As the room object names it (`furniture_owner_name`); a user has none. */
    ownerName: string | undefined;
    /** A user's `RoomObjectUserType`; 0 for a furni. */
    type: number;
    lowerCaseName: string;
}

/**
 * What a row of the furni area menu draws as its icon:
 * - `furni`: a floor furni's icon by its type id, a wall furni's by its type id and extras;
 * - `face`: a user's or a bot's head at direction 3, drawn unscaled;
 * - `object`: a pet's room object image (its type and figure, direction 180, scale 64), scaled down
 *   to fit as a furni icon is.
 */
export type FurniAreaMenuIcon =
    | { kind: 'furni'; url: string }
    | { kind: 'face'; figure: string }
    | { kind: 'object'; objectType: string; figure: string };

/** A row of the furni area menu: the object's chooser item and its icon. */
export interface FurniAreaMenuRow extends ChooserItem {
    /** None for a furni without a type id, a user without a figure, or a blocked user. */
    icon: FurniAreaMenuIcon | undefined;
    /** A user the session has blocked: named `infostand.blocked_user`, with no icon. */
    blocked: boolean;
}

/** The furni area menu while open: its rows, front-most object first, and the cursor it opened at. */
export interface FurniAreaMenu {
    rows: FurniAreaMenuRow[];
    x: number;
    y: number;
    /**
     * `overlapping.furni.selector.closeafterclick.desktop.enabled` as the menu opened: a row's click
     * closes it.
     */
    closeAfterClick: boolean;
}

/** A chooser that can hold the room's highlight. */
export type ChooserHighlightOwner = 'furniChooser' | 'userChooser' | 'furniAreaMenu';

/** The chooser row under the pointer, whose room object the room tints, and the chooser that shows it. */
export interface ChooserHighlight {
    owner: ChooserHighlightOwner;
    id: number;
    category: RoomObjectCategoryEnum;
}

type State = {
    furniChooserItems: ChooserItem[] | undefined;
    userChooserItems: ChooserItem[] | undefined;
    furniAreaMenu: FurniAreaMenu | undefined;
    chooserHighlight: ChooserHighlight | undefined;
};

type Actions = {
    setFurniChooserItems: (furniChooserItems: ChooserItem[] | undefined) => void;
    setUserChooserItems: (userChooserItems: ChooserItem[] | undefined) => void;
    setFurniAreaMenu: (furniAreaMenu: FurniAreaMenu | undefined) => void;
    setChooserHighlight: (chooserHighlight: ChooserHighlight | undefined) => void;
};

export const RoomChooserSliceInitialState: State = {
    furniChooserItems: undefined,
    userChooserItems: undefined,
    furniAreaMenu: undefined,
    chooserHighlight: undefined,
};

export type RoomChooserSlice = State & Actions;

export const createRoomChooserSlice: StateCreator<RoomChooserSlice, [], [], RoomChooserSlice> = set => ({
    ...RoomChooserSliceInitialState,
    setFurniChooserItems: furniChooserItems => set({ furniChooserItems }),
    setUserChooserItems: userChooserItems => set({ userChooserItems }),
    setFurniAreaMenu: furniAreaMenu => set({ furniAreaMenu }),
    setChooserHighlight: chooserHighlight => set({ chooserHighlight }),
});
