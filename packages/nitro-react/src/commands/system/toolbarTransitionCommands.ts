/**
 * A picture leaps from where it is shown into a toolbar icon, which bounces as it lands
 * (`animateToIcon`).
 *
 * The picture starts with its top-left at `x` / `y` and jumps linearly to 20 px right of the icon's
 * top-left, then is disposed. The jump takes `500 - |1 / distance * 100 * 500 * 0.5|` ms, so a short
 * leap is a quick one. Unless the icon is already bouncing, it drops and bounces 12 px over 400 ms
 * once the picture has had 8 ms longer than its jump.
 *
 * An icon the toolbar does not show gets no transition, and its picture is dropped.
 */
import { FurniId, IRoom, RoomGeometryScaleType, RoomObjectCategoryEnum, RoomObjectVariableEnum, Vector3d } from '@nitrodevco/nitro-api';
import { GetRenderer, GetRoomContentLoader, GetRoomEngine } from '@nitrodevco/nitro-renderer';
import { Container as PixiContainer, Rectangle, Texture } from 'pixi.js';

import { systemStore, ToolbarTransitionIcon } from '#base/context/system';
import { userStore } from '#base/context/user';
import { getGlobalRect } from '#base/theme';
import { destroyOwnedTexture } from '#base/utils';

/** The picture lands this far right of the icon's left edge. */
const LANDING_OFFSET_X = 20;
/** Waited after the jump before the icon bounces. */
const BOUNCE_EXTRA_WAIT_MS = 8;

/**
 * With `ownsTexture`, a texture made for the transition goes with it; a shared one (an asset's icon)
 * is left alone.
 */
export const createTransitionToIcon = (icon: ToolbarTransitionIcon, texture: Texture, ownsTexture: boolean, x: number, y: number) => {
    const { toolbarIconNodes, toolbarIconBounces, addToolbarTransition, setToolbarIconBounce } = systemStore.getState();
    const node = toolbarIconNodes[icon];

    if (!node || node.destroyed) {
        if (ownsTexture) destroyOwnedTexture(texture);

        return;
    }

    const target = getGlobalRect(node);
    const startX = Math.trunc(x);
    const startY = Math.trunc(y);
    const distanceX = startX - target.x;
    const distanceY = startY - target.y;
    const distance = Math.sqrt((distanceX * distanceX) + (distanceY * distanceY));
    // Flash's int of the formula: a leap under 50 px comes out at 0 or less, which is no leap at all.
    const durationMs = (distance > 0) ? Math.max(0, Math.trunc(500 - Math.abs(1 / distance * 100 * 500 * 0.5))) : 0;

    if (toolbarIconBounces[icon] === undefined) setToolbarIconBounce(icon, durationMs + BOUNCE_EXTRA_WAIT_MS);

    addToolbarTransition({
        texture,
        ownsTexture,
        x: startX,
        y: startY,
        deltaX: Math.trunc(target.x - startX) + LANDING_OFFSET_X,
        deltaY: Math.trunc(target.y - startY),
        durationMs,
    });
};

/**
 * For a picture the client draws in a window: a copy of the window's whole box as it shows now, from
 * its top-left.
 */
export const createTransitionFromNode = (icon: ToolbarTransitionIcon, node: PixiContainer) => {
    if (node.destroyed) return;

    const rect = getGlobalRect(node);

    if ((rect.width <= 0) || (rect.height <= 0)) return;

    const texture = GetRenderer().generateTexture({ target: node, frame: new Rectangle(0, 0, rect.width, rect.height) });

    createTransitionToIcon(icon, texture, true, rect.x, rect.y);
};

/**
 * Furni the user picked up themselves (`pickerId` is the user's id; an expired one comes with -1)
 * flies from its spot on the screen to the inventory icon. Not a builders club or temporary item,
 * not a floor item whose `furniture_disable_picking_animation` is 1, and not a sticky note or an
 * external image on the wall.
 *
 * The icon is drawn from the furni's own asset library, already loaded since the furni is in the
 * room, so the picture leaves as the furni goes rather than after an icon image is downloaded.
 */
export const createPickupTransition = (room: IRoom, objectId: number, category: RoomObjectCategoryEnum, pickerId: number) => {
    if ((pickerId !== userStore.getState().userId) || FurniId.isBuilderClubId(objectId) || FurniId.isTempId(objectId)) return;

    const object = room.getRoomObject(objectId, category);

    if (!object) return;

    const model = object.model;
    const typeId = model.getValue<number>(RoomObjectVariableEnum.FurnitureTypeId) ?? 0;
    const loader = GetRoomContentLoader();
    let type: string;
    let colorIndex: number;

    if (category === RoomObjectCategoryEnum.Wall) {
        if ((object.type.indexOf('post_it') !== -1) || (object.type.indexOf('external_image_wallitem') !== -1)) return;

        type = loader.getFurnitureWallNameForTypeId(typeId, model.getValue<string>(RoomObjectVariableEnum.FurnitureData) || undefined);
        colorIndex = loader.getFurnitureWallColorIndex(typeId);
    } else {
        if (model.getValue<number>(RoomObjectVariableEnum.FurnitureDisablePickingAnimation) === 1) return;

        type = loader.getFurnitureFloorNameForTypeId(typeId);
        colorIndex = loader.getFurnitureFloorColorIndex(typeId);
    }

    const location = room.getRoomObjectScreenLocation(objectId, category);

    if (!location || !type) return;

    // A render of its own, which the transition disposes when it lands.
    void GetRoomEngine().getGenericRoomObjectTexture(type, colorIndex.toString(), new Vector3d(), RoomGeometryScaleType.Icon).then((texture) => {
        if (texture) createTransitionToIcon('HTIE_ICON_INVENTORY', texture, true, location.x, location.y);
    });
};
