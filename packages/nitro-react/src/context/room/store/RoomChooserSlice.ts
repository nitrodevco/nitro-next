/**
 * The furni and user choosers' lists - what `FurniChooserWidget` and `UsersChooserWidget` hold as
 * `items` while their window is open (`RoomWidgetChooserContentEvent`). `undefined` is a closed
 * chooser: Flash builds the window with the first content and disposes it on close. Kept per room,
 * as Flash's widgets go with the room's desktop. Beside them, the furni area menu, which
 * `FurniChooserWidget` holds too (`_furniView3`, build 116; build 128 lists the room's users,
 * pets and bots in it as well). And since build 135, which of them has the row under the pointer
 * whose object the room tints (`RoomDesktop.unk_c444fc`).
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

/**
 * What a row of the furni area menu draws in its `furni_icon` (build 128's `UnknownClass_2b0901.unk_79340e`):
 * - `furni`: a floor furni's icon by its type id, a wall furni's by its type id and extras;
 * - `face`: a user's or a bot's face (`RoomObjectUserTypes.getVisualizationType` is `user`),
 *   `HabboFaceFocuser.focusUserFace` of its head at direction 3, drawn unscaled;
 * - `object`: any other unit's (a pet's) room object image (`getRoomObjectImage`: its type and
 *   figure, direction 180, scale 64), scaled down to fit as a furni icon is.
 */
export type FurniAreaMenuIcon =
    | { kind: 'furni'; url: string }
    | { kind: 'face'; figure: string }
    | { kind: 'object'; objectType: string; figure: string };

/** A row of the furni area menu (`UnknownClass_2b0901.open`): the object's chooser item and its icon. */
export interface FurniAreaMenuRow extends ChooserItem {
    /** None for a furni without a type id, a user without a figure, or a blocked user. */
    icon: FurniAreaMenuIcon | undefined;
    /** A user the session has blocked (`UserChooserWidgetHandler.unk_0c46c3`): named `infostand.blocked_user`, with no icon. */
    blocked: boolean;
}

/** The furni area menu while it is open: its rows, front-most object first, and the cursor it opened at. */
export interface FurniAreaMenu {
    rows: FurniAreaMenuRow[];
    x: number;
    y: number;
    /** `overlapping.furni.selector.closeafterclick.desktop.enabled` as the menu opened: a row's click closes it. */
    closeAfterClick: boolean;
}

/** Build 135: a chooser that can hold the room's highlight - the furni chooser, the user chooser, the furni area menu. */
export type ChooserHighlightOwner = 'furniChooser' | 'userChooser' | 'furniAreaMenu';

/**
 * Build 135: the chooser row under the pointer, whose room object the room tints
 * (`RoomDesktop.unk_6d2c5e`), and the chooser that shows it (`unk_c444fc`).
 */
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
