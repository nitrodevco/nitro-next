/**
 * The furni and user choosers' lists - what `FurniChooserWidget` and `UsersChooserWidget` hold as
 * `items` while their window is open (`RoomWidgetChooserContentEvent`). `undefined` is a closed
 * chooser: Flash builds the window with the first content and disposes it on close. Kept per room,
 * as Flash's widgets go with the room's desktop. Beside them, build 116's furni area menu, which its
 * `FurniChooserWidget` holds too (`_furniView3`).
 */
import { RoomObjectCategoryEnum } from '@nitrodevco/nitro-api';
import { StateCreator } from 'zustand';

/** `ChooserItem`: one row of a chooser - an object of the room, its name, owner and user type. */
export interface ChooserItem {
    id: number;
    category: RoomObjectCategoryEnum;
    name: string;
    /** The furni's owner as the room object names it (`furniture_owner_name`); a user has none. */
    ownerName: string | undefined;
    /** A user's `RoomObjectUserType`; 0 for a furni. */
    type: number;
    lowerCaseName: string;
}

/** A row of build 116's furni area menu (`UnknownClass_2b0901.open`): the furni's chooser item and its icon's url. */
export interface FurniAreaMenuRow extends ChooserItem {
    /** A floor furni's icon by its type id, a wall furni's by its type id and extras; none without a type id. */
    iconUrl: string | undefined;
}

/** Build 116's furni area menu while it is open: its rows, front-most furni first, and the cursor it opened at. */
export interface FurniAreaMenu {
    rows: FurniAreaMenuRow[];
    x: number;
    y: number;
    /** `overlapping.furni.selector.closeafterclick.desktop.enabled` as the menu opened: a row's click closes it. */
    closeAfterClick: boolean;
}

type State = {
    furniChooserItems: ChooserItem[] | undefined;
    userChooserItems: ChooserItem[] | undefined;
    furniAreaMenu: FurniAreaMenu | undefined;
};

type Actions = {
    setFurniChooserItems: (furniChooserItems: ChooserItem[] | undefined) => void;
    setUserChooserItems: (userChooserItems: ChooserItem[] | undefined) => void;
    setFurniAreaMenu: (furniAreaMenu: FurniAreaMenu | undefined) => void;
};

export const RoomChooserSliceInitialState: State = {
    furniChooserItems: undefined,
    userChooserItems: undefined,
    furniAreaMenu: undefined,
};

export type RoomChooserSlice = State & Actions;

export const createRoomChooserSlice: StateCreator<RoomChooserSlice, [], [], RoomChooserSlice> = set => ({
    ...RoomChooserSliceInitialState,
    setFurniChooserItems: furniChooserItems => set({ furniChooserItems }),
    setUserChooserItems: userChooserItems => set({ userChooserItems }),
    setFurniAreaMenu: furniAreaMenu => set({ furniAreaMenu }),
});
