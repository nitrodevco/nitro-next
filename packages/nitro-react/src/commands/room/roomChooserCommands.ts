/**
 * The furni and user choosers' content - Flash's `FurniChooserWidgetHandler` and
 * `UserChooserWidgetHandler` with the list half of `FurniChooserWidget` / `UsersChooserWidget`:
 * a row per furni (floor and wall) or per user of the room, sorted by name and then id
 * (`sortOn(["lowerCaseName", "id"], [null, NUMERIC])`). A furni row is named after its furni data
 * - a poster after its own `poster_<n>_name` - and carries the owner name its room object holds;
 * a user row carries the user's type. Rows with an id of 0 or less (a ghost being placed) are not
 * listed. Opening a chooser that is open builds its list again, as a second `:furni` does.
 *
 * Build 116's furni area menu lists the same rows for the furni under a right click
 * (`FurniChooserWidget.unk_89b029`, `UnknownClass_2b0901`).
 */
import { IRoomObject, RoomControllerLevelEnum, RoomObjectCategoryEnum, RoomObjectVariableEnum } from '@nitrodevco/nitro-api';
import { GetRoomEngine } from '@nitrodevco/nitro-renderer';

import { ChooserItem, FurniAreaMenuRow, getRoom, roomStore } from '#base/context/room';
import { configBoolean, systemStore } from '#base/context/system';
import { furniAreaMenuHitTolerance } from '#base/utils';

const chooserItem = (id: number, category: RoomObjectCategoryEnum, name: string, ownerName: string | undefined, type: number = 0): ChooserItem => ({ id, category, name, ownerName, type, lowerCaseName: name.toLowerCase() });

/** `sortOn(["lowerCaseName", "id"], [null, Array.NUMERIC])`. */
const sortItems = (items: ChooserItem[]) => items.sort((a, b) => ((a.lowerCaseName < b.lowerCaseName) ? -1 : ((a.lowerCaseName > b.lowerCaseName) ? 1 : (a.id - b.id))));

/** `getLocalization(key, key)`. */
const localization = (key: string) => systemStore.getState().localizations[key] ?? key;

/** `FurniChooserWidgetHandler.getChooserItemFor`: a floor or wall object's row. */
const getFurniChooserItem = (object: IRoomObject | undefined, category: RoomObjectCategoryEnum): ChooserItem | undefined => {
    if (!object) return undefined;

    const { floorItems, wallItems } = systemStore.getState();
    const typeId = object.model.getValue<number>(RoomObjectVariableEnum.FurnitureTypeId) ?? 0;
    const ownerName = object.model.getValue<string>(RoomObjectVariableEnum.FurnitureOwnerName);

    if (category === RoomObjectCategoryEnum.Floor) {
        const furniData = floorItems[typeId];

        return chooserItem(object.id, category, furniData ? furniData.localizedName : object.type, ownerName);
    }

    if (category === RoomObjectCategoryEnum.Wall) {
        const type = object.type;

        if (type.indexOf('poster') === 0) {
            const posterId = parseInt(type.replace('poster', ''), 10);

            return chooserItem(object.id, category, localization(`poster_${posterId}_name`), ownerName);
        }

        const furniData = wallItems[typeId];

        return chooserItem(object.id, category, furniData?.localizedName.length ? furniData.localizedName : type, ownerName);
    }

    return undefined;
};

/** `handleFurniChooserRequest` -> `onChooserContent`: every floor and wall furni of the room. Build 116's closes its area menu first. */
export const openFurniChooser = () => {
    const room = getRoom();

    if (!room) return;

    closeFurniAreaMenu();

    const items: ChooserItem[] = [];

    for (const category of [ RoomObjectCategoryEnum.Floor, RoomObjectCategoryEnum.Wall ]) {
        for (const object of room.getRoomObjectsForCategory(category)) {
            const item = getFurniChooserItem(object, category);

            if (item && (item.id > 0)) items.push(item);
        }
    }

    roomStore.getState().setFurniChooserItems(sortItems(items));
};

export const closeFurniChooser = () => roomStore.getState().setFurniChooserItems(undefined);

/**
 * `onUpdateFurniChooser` (`RWROUE_FURNI_ADDED`) -> `RWRWM_FURNI_CHOOSER_ADD` -> `onChooserContentAdded`:
 * a furni that came into the room joins the open list, at its end.
 */
export const addFurniChooserItem = (objectId: number, category: RoomObjectCategoryEnum) => {
    const { furniChooserItems, setFurniChooserItems } = roomStore.getState();
    const room = getRoom();

    if (!furniChooserItems || !room) return;

    const item = getFurniChooserItem(room.getRoomObject(objectId, category), category);

    if (!item || (item.id <= 0) || furniChooserItems.some(existing => existing.id === item.id)) return;

    setFurniChooserItems([ ...furniChooserItems, item ]);
};

/** `onUpdateFurniChooser` (`RWROUE_FURNI_REMOVED`): a furni that left the room leaves the open list. */
export const removeFurniChooserItem = (objectId: number, category: RoomObjectCategoryEnum) => {
    const { furniChooserItems, setFurniChooserItems } = roomStore.getState();

    if (!furniChooserItems) return;

    const index = furniChooserItems.findIndex(item => (item.id === objectId) && (item.category === category));

    if (index >= 0) setFurniChooserItems(furniChooserItems.filter((_, i) => i !== index));
};

/**
 * `UnknownClass_2b0901.unk_79340e`: the icon a row shows - a floor furni's by its type id, a wall
 * furni's by its type id and extras (a poster's number) - none for an object with no type id.
 */
const furniAreaMenuIconUrl = (object: IRoomObject, category: RoomObjectCategoryEnum): string | undefined => {
    const typeId = object.model.getValue<number>(RoomObjectVariableEnum.FurnitureTypeId);

    if (!Number.isFinite(typeId)) return undefined;

    if (category === RoomObjectCategoryEnum.Wall) return GetRoomEngine().getFurnitureWallIconUrl(typeId, object.model.getValue<string>(RoomObjectVariableEnum.FurnitureExtras));

    return GetRoomEngine().getFurnitureFloorIconUrl(typeId);
};

/**
 * Build 116's furni area menu, opened by a right click on the room at the canvas point `x`, `y`
 * (`RoomDesktop.unk_da51e0` -> `FurniChooserWidget.unk_89b029` -> `UnknownClass_2b0901.open`):
 * not while an object is being placed or moved, nor with `overlapping.furni.selector.desktop.enabled`
 * set off (unset is on). Any open menu closes first; then every object under the point within
 * `round(scale * 0.2)` px of the canvas geometry's scale gives a row, front-most first, if it is a
 * floor or wall furni with a chooser item (`getChooserItemFor`, an id above 0). No row, no menu.
 * Whether a row's click is to close it is read as it opens (`overlapping.furni.selector.closeafterclick.desktop.enabled`,
 * unset is on). Whether a menu opened.
 */
export const openFurniAreaMenu = (x: number, y: number): boolean => {
    const room = getRoom();
    const canvas = room?.canvas;
    const { selectedObject, setFurniAreaMenu } = roomStore.getState();

    if (!room || !canvas || selectedObject || !configBoolean('overlapping.furni.selector.desktop.enabled', true)) return false;

    closeFurniAreaMenu();

    const rows: FurniAreaMenuRow[] = [];

    for (const object of canvas.getRoomObjectsAt(x, y, furniAreaMenuHitTolerance(canvas.geometry.scale))) {
        const category = room.getRoomObjectCategoryForType(object.type);
        const item = getFurniChooserItem(object, category);

        if (!item || (item.id <= 0)) continue;

        rows.push({ ...item, iconUrl: furniAreaMenuIconUrl(object, category) });
    }

    if (!rows.length) return false;

    setFurniAreaMenu({ rows, x, y, closeAfterClick: configBoolean('overlapping.furni.selector.closeafterclick.desktop.enabled', true) });

    return true;
};

/** `FurniChooserWidget._furniView2`: the area menu closes - on a press on the room, a row's click, the chooser opening. */
export const closeFurniAreaMenu = () => {
    if (roomStore.getState().furniAreaMenu) roomStore.getState().setFurniAreaMenu(undefined);
};

/**
 * `onUpdateFurniChooser` (`RWROUE_FURNI_REMOVED`) -> `UnknownClass_2b0901.remove`: a furni that left
 * the room drops its row, and the menu closes with its last.
 */
export const removeFurniAreaMenuRow = (objectId: number, category: RoomObjectCategoryEnum) => {
    const { furniAreaMenu, setFurniAreaMenu } = roomStore.getState();

    if (!furniAreaMenu?.rows.some(row => (row.id === objectId) && (row.category === category))) return;

    const rows = furniAreaMenu.rows.filter(row => (row.id !== objectId) || (row.category !== category));

    setFurniAreaMenu(rows.length ? { ...furniAreaMenu, rows } : undefined);
};

/**
 * `UserChooserWidgetHandler.isChooserDisabled` (WIN63-202610191507 UserChooserWidgetHandler.as:85-88): the room's
 * configuration items turned the user chooser off, and the user has no rights in the room. Rights holders keep it.
 */
export const isUserChooserDisabled = () => {
    const room = getRoom();

    return !!room && ((room.getRoomValue<number>(RoomObjectVariableEnum.ChooserDisabled) ?? 0) === 1) && (Number(roomStore.getState().controllerLevel) < Number(RoomControllerLevelEnum.Guest));
};

/**
 * `handleUserChooserRequest` -> `onChooserContent`: every user, pet and bot of the room, with its type.
 * Nothing while the chooser is disabled (WIN63-202610191507 UserChooserWidgetHandler.as:143-146), so a list
 * refresh after a user enters or leaves does not build it either.
 */
export const openUserChooser = () => {
    const room = getRoom();

    if (!room || isUserChooserDisabled()) return;

    const { usersByRoomObjectId, setUserChooserItems } = roomStore.getState();
    const items: ChooserItem[] = [];

    for (const object of room.getRoomObjectsForCategory(RoomObjectCategoryEnum.Unit)) {
        const user = usersByRoomObjectId[object.id];

        if (user) items.push(chooserItem(user.objectId, RoomObjectCategoryEnum.Unit, user.name, undefined, Number(user.userType)));
    }

    setUserChooserItems(sortItems(items));
};

export const closeUserChooser = () => roomStore.getState().setUserChooserItems(undefined);

/** `onUpdateUserChooser`'s delayed request: the list is built again, if the chooser is still open. */
export const refreshUserChooser = () => {
    if (roomStore.getState().userChooserItems) openUserChooser();
};
