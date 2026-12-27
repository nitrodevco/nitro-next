/**
 * The furni and user choosers' rows (`FurniChooserWidget`, `UsersChooserWidget`) and the furni area
 * menu, which lists the same rows for what is under a right click. There is a row per furni or per
 * user, sorted by name and then id; rows with an id of 0 or less (a ghost being placed) are not
 * listed. Opening a chooser that is open builds its list again, as a second `:furni` does.
 *
 * The row under the pointer, in any of the three, tints its object in the room (`hoverChooserRow`).
 */
import { IRoomObject, IRoomUserData, RoomControllerLevelEnum, RoomObjectCategoryEnum, RoomObjectUserType, RoomObjectUserTypeUtils, RoomObjectVariableEnum } from '@nitrodevco/nitro-api';
import { GetRoomEngine } from '@nitrodevco/nitro-renderer';

import { ChooserHighlightOwner, ChooserItem, FurniAreaMenuIcon, FurniAreaMenuRow, getRoom, roomStore } from '#base/context/room';
import { configBoolean, systemStore } from '#base/context/system';
import { userStore } from '#base/context/user';
import { chooserHighlightsAvatarOnly, furniAreaMenuHitTolerance, nextChooserHighlight } from '#base/utils';

const chooserItem = (id: number, category: RoomObjectCategoryEnum, name: string, ownerName: string | undefined, type: number = 0): ChooserItem => ({ id, category, name, ownerName, type, lowerCaseName: name.toLowerCase() });

const sortItems = (items: ChooserItem[]) => items.sort((a, b) => ((a.lowerCaseName < b.lowerCaseName) ? -1 : ((a.lowerCaseName > b.lowerCaseName) ? 1 : (a.id - b.id))));

const localization = (key: string) => systemStore.getState().localizations[key] ?? key;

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

/** Every floor and wall furni of the room. The area menu closes first. */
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

/**
 * Not Flash's: Flash's furni chooser closing on a hovered row leaves the room's tint on until the
 * next hover; here the tint goes with it.
 */
export const closeFurniChooser = () => {
    clearChooserHighlight('furniChooser');
    roomStore.getState().setFurniChooserItems(undefined);
};

/** A furni that came into the room joins the open list, at its end. */
export const addFurniChooserItem = (objectId: number, category: RoomObjectCategoryEnum) => {
    const { furniChooserItems, setFurniChooserItems } = roomStore.getState();
    const room = getRoom();

    if (!furniChooserItems || !room) return;

    const item = getFurniChooserItem(room.getRoomObject(objectId, category), category);

    if (!item || (item.id <= 0) || furniChooserItems.some(existing => existing.id === item.id)) return;

    setFurniChooserItems([ ...furniChooserItems, item ]);
};

/** A furni that left the room leaves the open list. */
export const removeFurniChooserItem = (objectId: number, category: RoomObjectCategoryEnum) => {
    const { furniChooserItems, setFurniChooserItems } = roomStore.getState();

    if (!furniChooserItems) return;

    const index = furniChooserItems.findIndex(item => (item.id === objectId) && (item.category === category));

    if (index >= 0) setFurniChooserItems(furniChooserItems.filter((_, i) => i !== index));
};

/**
 * A floor furni's icon by its type id, a wall furni's by its type id and extras (a poster's number).
 * None for an object with no type id.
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
 * A user's or a bot's face from its room object's figure (none without one); a pet's is its room
 * object image.
 */
const furniAreaMenuUnitIcon = (object: IRoomObject): FurniAreaMenuIcon | undefined => {
    const figure = object.model.getValue<string>(RoomObjectVariableEnum.Figure) ?? '';

    // A bot is drawn as a user.
    if (RoomObjectUserTypeUtils.getAvatarRealTypeByName(object.type) === RoomObjectUserType.User) return figure.length ? { kind: 'face', figure } : undefined;

    return { kind: 'object', objectType: object.type, figure };
};

const getUserChooserItem = (user: IRoomUserData): ChooserItem => chooserItem(user.objectId, RoomObjectCategoryEnum.Unit, user.name, undefined, Number(user.userType));

/** A user (not a pet or a bot) the session has blocked. */
const isBlockedUser = (user: IRoomUserData): boolean => (user.userType === RoomObjectUserType.User) && userStore.getState().blockedUserIds.includes(user.webID);

/**
 * Opens the furni area menu for a right click at the canvas point `x`, `y`: not while an object is
 * being placed or moved, nor with `overlapping.furni.selector.desktop.enabled` set off (unset is
 * on). Any open menu closes first. Every object under the point, within a tolerance of a fifth of
 * the canvas scale, gives a row, front-most first:
 * - a floor or wall furni with a chooser row, with its icon;
 * - a user, pet or bot, by the user chooser's row, unless the user chooser is disabled (read once as
 *   the menu opens). A blocked user has no icon and is named `infostand.blocked_user`.
 *
 * No row, no menu. Whether a row's click closes it is read as it opens
 * (`overlapping.furni.selector.closeafterclick.desktop.enabled`, unset is on). Returns whether a
 * menu opened.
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

/** Closes on a press on the room, a row's click or the chooser opening. Its highlight comes off first. */
export const closeFurniAreaMenu = () => {
    if (!roomStore.getState().furniAreaMenu) return;

    clearChooserHighlight('furniAreaMenu');
    roomStore.getState().setFurniAreaMenu(undefined);
};

/** An object that left the room drops its row, and the menu closes with its last. */
export const removeFurniAreaMenuRow = (objectId: number, category: RoomObjectCategoryEnum) => {
    const { furniAreaMenu, setFurniAreaMenu } = roomStore.getState();

    if (!furniAreaMenu?.rows.some(row => (row.id === objectId) && (row.category === category))) return;

    // Whichever row it hovers, the menu takes its highlight off first.
    clearChooserHighlight('furniAreaMenu');

    const rows = furniAreaMenu.rows.filter(row => (row.id !== objectId) || (row.category !== category));

    setFurniAreaMenu(rows.length ? { ...furniAreaMenu, rows } : undefined);
};

/** The room's configuration items turned the user chooser off, and the user has no rights in the room. */
export const isUserChooserDisabled = () => {
    const room = getRoom();

    return !!room && ((room.getRoomValue<number>(RoomObjectVariableEnum.ChooserDisabled) ?? 0) === 1) && (Number(roomStore.getState().controllerLevel) < Number(RoomControllerLevelEnum.Guest));
};

/**
 * Every user, pet and bot of the room, with its type. Nothing while the chooser is disabled, so a
 * list refresh after a user enters or leaves does not build it either.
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

/** Not Flash's: the tint of a hovered row goes as the chooser closes, as in `closeFurniChooser`. */
export const closeUserChooser = () => {
    clearChooserHighlight('userChooser');
    roomStore.getState().setUserChooserItems(undefined);
};

/** Builds the list again, if the chooser is still open. */
export const refreshUserChooser = () => {
    if (roomStore.getState().userChooserItems) openUserChooser();
};

/**
 * Tints the item's object in the room from the next frame on, or nothing for none. A user's or a
 * bot's avatar alone is tinted.
 */
const highlightRoomObject = (item: { id: number; category: RoomObjectCategoryEnum } | undefined) => {
    const room = getRoom();
    const canvas = room?.canvas;

    if (!room || !canvas) return;

    const object = item ? (room.getRoomObject(item.id, item.category) ?? null) : null;

    canvas.setHighlightedObject(object, !!item && chooserHighlightsAvatarOnly(item.category, object?.type));
};

/**
 * Called as the row under the pointer changes: that row's object is tinted until the pointer leaves
 * the row. One chooser holds the highlight at a time. A row of another takes it over, and the one
 * that held it takes its own hover off its row (the views follow `chooserHighlight`). A chooser that
 * drops a row while it does not hold the highlight changes nothing.
 */
export const hoverChooserRow = (owner: ChooserHighlightOwner, item: { id: number; category: RoomObjectCategoryEnum } | undefined) => {
    const { chooserHighlight, setChooserHighlight } = roomStore.getState();
    const change = nextChooserHighlight(chooserHighlight, owner, item);

    if (!change.changed) return;

    setChooserHighlight(change.highlight);
    highlightRoomObject(change.highlight);
};

/**
 * The chooser that holds the highlight (or only `owner`, when given) takes its hover off its row,
 * and the room its tint. Happens when the stage loses the pointer and when a chooser that holds it
 * closes.
 */
export const clearChooserHighlight = (owner?: ChooserHighlightOwner) => {
    const holder = roomStore.getState().chooserHighlight?.owner;

    if (holder && (!owner || (holder === owner))) hoverChooserRow(holder, undefined);
};
