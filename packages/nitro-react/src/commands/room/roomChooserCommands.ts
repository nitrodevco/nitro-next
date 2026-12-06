/**
 * The furni and user choosers' content - Flash's `FurniChooserWidgetHandler` and
 * `UserChooserWidgetHandler` with the list half of `FurniChooserWidget` / `UsersChooserWidget`:
 * a row per furni (floor and wall) or per user of the room, sorted by name and then id
 * (`sortOn(["lowerCaseName", "id"], [null, NUMERIC])`). A furni row is named after its furni data
 * - a poster after its own `poster_<n>_name` - and carries the owner name its room object holds;
 * a user row carries the user's type. Rows with an id of 0 or less (a ghost being placed) are not
 * listed. Opening a chooser that is open builds its list again, as a second `:furni` does.
 *
 * The furni area menu lists the same rows for what is under a right click
 * (`FurniChooserWidget.unk_89b029`, `UnknownClass_2b0901`): the furni since build 116, and since
 * build 128 the users, pets and bots too, by the user chooser's rows.
 *
 * Since build 135 the row under the pointer, in any of the three, tints its object in the room
 * (`hoverChooserRow`).
 */
import { IRoomObject, IRoomUserData, RoomControllerLevelEnum, RoomObjectCategoryEnum, RoomObjectUserType, RoomObjectUserTypeUtils, RoomObjectVariableEnum } from '@nitrodevco/nitro-api';
import { GetRoomEngine } from '@nitrodevco/nitro-renderer';

import { ChooserHighlightOwner, ChooserItem, FurniAreaMenuIcon, FurniAreaMenuRow, getRoom, roomStore } from '#base/context/room';
import { configBoolean, systemStore } from '#base/context/system';
import { userStore } from '#base/context/user';
import { chooserHighlightsAvatarOnly, furniAreaMenuHitTolerance, nextChooserHighlight } from '#base/utils';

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

/** Not Flash's: build 135's furni chooser closing on a hovered row leaves the room's tint on until the next hover; here it goes with it. */
export const closeFurniChooser = () => {
    clearChooserHighlight('furniChooser');
    roomStore.getState().setFurniChooserItems(undefined);
};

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
 * `UnknownClass_2b0901.unk_79340e` for a furni: a floor furni's icon by its type id, a wall furni's
 * by its type id and extras (a poster's number) - none for an object with no type id.
 */
const furniAreaMenuFurniIcon = (object: IRoomObject, category: RoomObjectCategoryEnum): FurniAreaMenuIcon | undefined => {
    const typeId = object.model.getValue<number>(RoomObjectVariableEnum.FurnitureTypeId);

    if (!Number.isFinite(typeId)) return undefined;

    const url = (category === RoomObjectCategoryEnum.Wall)
        ? GetRoomEngine().getFurnitureWallIconUrl(typeId, object.model.getValue<string>(RoomObjectVariableEnum.FurnitureExtras))
        : GetRoomEngine().getFurnitureFloorIconUrl(typeId);

    return url ? { kind: 'furni', url } : undefined;
};

/**
 * Build 128's `UnknownClass_2b0901.unk_79340e` for a unit: a user's or a bot's face from its room
 * object's figure (none without one), any other unit's (a pet's) room object image.
 */
const furniAreaMenuUnitIcon = (object: IRoomObject): FurniAreaMenuIcon | undefined => {
    const figure = object.model.getValue<string>(RoomObjectVariableEnum.Figure) ?? '';

    // `RoomObjectUserTypes.getVisualizationType(type) == USER`: a bot is drawn as a user.
    if (RoomObjectUserTypeUtils.getAvatarRealTypeByName(object.type) === RoomObjectUserType.User) return figure.length ? { kind: 'face', figure } : undefined;

    return { kind: 'object', objectType: object.type, figure };
};

/** `UserChooserWidgetHandler.getChooserItemFor` (build 128): the unit's row, by its room user data. */
const getUserChooserItem = (user: IRoomUserData): ChooserItem => chooserItem(user.objectId, RoomObjectCategoryEnum.Unit, user.name, undefined, Number(user.userType));

/**
 * `UserChooserWidgetHandler.unk_0c46c3` (build 128): the unit is a user (not a pet or a bot) the
 * session has blocked.
 */
const isBlockedUser = (user: IRoomUserData): boolean => (user.userType === RoomObjectUserType.User) && userStore.getState().blockedUserIds.includes(user.webID);

/**
 * The furni area menu, opened by a right click on the room at the canvas point `x`, `y`
 * (`RoomDesktop.unk_da51e0` -> `FurniChooserWidget.unk_89b029` -> `UnknownClass_2b0901.open`):
 * not while an object is being placed or moved, nor with `overlapping.furni.selector.desktop.enabled`
 * set off (unset is on). Any open menu closes first; then every object under the point within
 * `round(scale * 0.2)` px of the canvas geometry's scale gives a row, front-most first:
 * - a floor or wall furni with a chooser item (`getChooserItemFor`, an id above 0), with its icon;
 * - since build 128, a user, pet or bot with room user data, by the user chooser's row - none while
 *   the user chooser is disabled (`isChooserDisabled`, read once as the menu opens). A blocked user
 *   has no icon and is named `infostand.blocked_user` (`FurniAreaMenuView`); the rest have theirs.
 *
 * No row, no menu. Whether a row's click is to close it is read as it opens
 * (`overlapping.furni.selector.closeafterclick.desktop.enabled`, unset is on). Whether a menu opened.
 */
export const openFurniAreaMenu = (x: number, y: number): boolean => {
    const room = getRoom();
    const canvas = room?.canvas;
    const { selectedObject, setFurniAreaMenu } = roomStore.getState();

    if (!room || !canvas || selectedObject || !configBoolean('overlapping.furni.selector.desktop.enabled', true)) return false;

    closeFurniAreaMenu();

    const rows: FurniAreaMenuRow[] = [];
    const listsUnits = !isUserChooserDisabled();

    for (const object of canvas.getRoomObjectsAt(x, y, furniAreaMenuHitTolerance(canvas.geometry.scale))) {
        const category = room.getRoomObjectCategoryForType(object.type);

        if (category === RoomObjectCategoryEnum.Unit) {
            const user = listsUnits ? roomStore.getState().usersByRoomObjectId[object.id] : undefined;

            if (!user) continue;

            const blocked = isBlockedUser(user);

            rows.push({ ...getUserChooserItem(user), icon: blocked ? undefined : furniAreaMenuUnitIcon(object), blocked });

            continue;
        }

        const item = getFurniChooserItem(object, category);

        if (!item || (item.id <= 0)) continue;

        rows.push({ ...item, icon: furniAreaMenuFurniIcon(object, category), blocked: false });
    }

    if (!rows.length) return false;

    setFurniAreaMenu({ rows, x, y, closeAfterClick: configBoolean('overlapping.furni.selector.closeafterclick.desktop.enabled', true) });

    return true;
};

/**
 * `FurniChooserWidget._furniView2`: the area menu closes - on a press on the room, a row's click, the
 * chooser opening. Build 135's `UnknownClass_2b0901.dispose` takes its highlight off first.
 */
export const closeFurniAreaMenu = () => {
    if (!roomStore.getState().furniAreaMenu) return;

    clearChooserHighlight('furniAreaMenu');
    roomStore.getState().setFurniAreaMenu(undefined);
};

/**
 * `onUpdateFurniChooser` (`RWROUE_FURNI_REMOVED`), and build 128's `_furniView32` on
 * `RWROUE_USER_REMOVED` too -> `UnknownClass_2b0901.remove`: an object that left the room drops its
 * row, and the menu closes with its last.
 */
export const removeFurniAreaMenuRow = (objectId: number, category: RoomObjectCategoryEnum) => {
    const { furniAreaMenu, setFurniAreaMenu } = roomStore.getState();

    if (!furniAreaMenu?.rows.some(row => (row.id === objectId) && (row.category === category))) return;

    // Build 135: whichever row it hovers, the menu takes its highlight off first.
    clearChooserHighlight('furniAreaMenu');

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

        if (user) items.push(getUserChooserItem(user));
    }

    setUserChooserItems(sortItems(items));
};

/** Not Flash's: the tint of a hovered row goes as the chooser closes (`closeFurniChooser`). */
export const closeUserChooser = () => {
    clearChooserHighlight('userChooser');
    roomStore.getState().setUserChooserItems(undefined);
};

/** `onUpdateUserChooser`'s delayed request: the list is built again, if the chooser is still open. */
export const refreshUserChooser = () => {
    if (roomStore.getState().userChooserItems) openUserChooser();
};

/**
 * Build 135's `RoomEngine.unk_5f0bea`: the room's canvas tints the item's object from its next frame
 * on (`RoomSpriteCanvas.unk_8a41b3`), or nothing for none - a user's or a bot's avatar alone
 * (`chooserHighlightsAvatarOnly`).
 */
const highlightRoomObject = (item: { id: number; category: RoomObjectCategoryEnum } | undefined) => {
    const room = getRoom();
    const canvas = room?.canvas;

    if (!room || !canvas) return;

    const object = item ? (room.getRoomObject(item.id, item.category) ?? null) : null;

    canvas.setHighlightedObject(object, !!item && chooserHighlightsAvatarOnly(item.category, object?.type));
};

/**
 * Build 135's `RoomDesktop.unk_6d2c5e`, which a chooser calls as the row under the pointer changes
 * (`TableView.onRowHoveredCallback`; the area menu's `unk_2b6b64` and `_disposed3`): that row's
 * object is tinted in the room until it leaves the pointer. One chooser holds the highlight at a
 * time - a row of another takes it over, and the one that held it takes its own hover off its row
 * (`_ownRoomEngine4` -> the view's `_disposed3`; here the views follow `chooserHighlight`) - and
 * a chooser that drops a row while it does not hold the highlight changes nothing.
 */
export const hoverChooserRow = (owner: ChooserHighlightOwner, item: { id: number; category: RoomObjectCategoryEnum } | undefined) => {
    const { chooserHighlight, setChooserHighlight } = roomStore.getState();
    const change = nextChooserHighlight(chooserHighlight, owner, item);

    if (!change.changed) return;

    setChooserHighlight(change.highlight);
    highlightRoomObject(change.highlight);
};

/**
 * Build 135's `RoomDesktop._ownRoomEngine4`: the chooser that holds the highlight - or only `owner`,
 * when given - takes its hover off its row, and the room its tint. The stage losing the pointer
 * (`MOUSE_LEAVE`, `pointerCancel`) does it, as does a chooser that closes while it holds it.
 */
export const clearChooserHighlight = (owner?: ChooserHighlightOwner) => {
    const holder = roomStore.getState().chooserHighlight?.owner;

    if (holder && (!owner || (holder === owner))) hoverChooserRow(holder, undefined);
};
