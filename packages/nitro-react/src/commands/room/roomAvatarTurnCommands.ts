/**
 * Drag to turn (`RoomDesktop`): a press held on the own avatar and dragged sideways turns it where
 * it stands, and letting go on the room sends the turn (`TurnToComposer`). The local turn is only a
 * preview: the server's next update of the avatar is what it ends as.
 */
import { AvatarActionStateType, RoomObjectCategoryEnum, RoomObjectVariableEnum, Vector3d } from '@nitrodevco/nitro-api';
import { TurnToComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { getRoom, roomStore } from '#base/context/room';
import { avatarTurnTargetTile, AvatarTurnTracker, getTimer } from '#base/utils';

export interface AvatarTurnState {
    /** The press on the own avatar being dragged, while it is held. */
    tracker: AvatarTurnTracker | undefined;
    /**
     * The last press turned the avatar, which keeps the click that follows the release from walking
     * the avatar or opening its menu.
     */
    turned: boolean;
}

/** Body and head directions in degrees. */
const turnOwnAvatar = (bodyDegrees: number, headDegrees: number) => getRoom()?.updateRoomObjectUserDirection(roomStore.getState().ownRoomIndex, new Vector3d(bodyDegrees), headDegrees);

/**
 * Pointer down at the canvas point `x`, `y`: clears the flag and drops any tracker. A tracker starts
 * when the user is not spectating, holds none of Ctrl, Alt and Shift, is placing or moving nothing,
 * and the first avatar the point hits (no tolerance) is their own, standing, or sitting where they
 * may stand up (`sit <h> 1`: on the floor, not on a seat). It keeps the press, its time and the
 * avatar's body and head directions; a head with none takes the body's.
 *
 * Not ported: the SnowWar arena, so there are no game sessions, where Flash starts no turn.
 */
export const pressAvatarTurn = (state: AvatarTurnState, x: number, y: number, altKey: boolean, ctrlKey: boolean, shiftKey: boolean) => {
    state.turned = false;
    state.tracker = undefined;

    const room = getRoom();
    const { isSpectator, selectedObject, ownRoomIndex } = roomStore.getState();

    if (!room?.canvas || isSpectator || altKey || ctrlKey || shiftKey || selectedObject) return;

    const avatar = room.canvas.getRoomObjectsAt(x, y).find(object => room.getRoomObjectCategoryForType(object.type) === RoomObjectCategoryEnum.Unit);

    if (!avatar || (avatar.id !== ownRoomIndex)) return;

    const posture = avatar.model.getValue<AvatarActionStateType>(RoomObjectVariableEnum.FigurePosture);
    // The model holds the user update's stand-up flag (the third `sit` token).
    const canStandUp = Number(avatar.model.getValue<boolean>(RoomObjectVariableEnum.FigureCanStandUp)) === 1;

    if ((posture !== AvatarActionStateType.Stand) && ((posture !== AvatarActionStateType.Sit) || !canStandUp)) return;

    const bodyDegrees = avatar.getDirection().x;
    // `undefined` before the avatar's first update.
    const headDegrees = avatar.model.getValue<number>(RoomObjectVariableEnum.HeadDirection);

    state.tracker = new AvatarTurnTracker({ x, y }, getTimer(), bodyDegrees, Number.isFinite(headDegrees) ? headDegrees : bodyDegrees);
};

/**
 * Drops the tracker. A release on the room with the avatar turned sends the turn, towards the tile
 * next to the own avatar in that direction. Any other end, or the avatar's place unknown, sends
 * nothing and puts a turned avatar back to the directions it had at the press.
 */
const dropAvatarTurn = (state: AvatarTurnState, send: Send | undefined) => {
    const tracker = state.tracker;

    if (!tracker) return;

    state.tracker = undefined;

    const direction = tracker.direction;

    if (direction === undefined) return;

    const location = getRoom()?.getRoomObject(roomStore.getState().ownRoomIndex, RoomObjectCategoryEnum.Unit)?.getLocation();

    if (send && location) {
        send(new TurnToComposer(avatarTurnTargetTile(location.x, location.y, direction)));

        return;
    }

    turnOwnAvatar(tracker.bodyDegrees, tracker.headDegrees);
};

/** The release on the room, which sends a turn the drag made. */
export const releaseAvatarTurn = (send: Send, state: AvatarTurnState) => dropAvatarTurn(state, send);

/**
 * For any other event while a press is tracked (a release off the room, the pointer leaving it, a
 * click without a release before it): nothing is sent and a turned avatar is put back.
 */
export const cancelAvatarTurn = (state: AvatarTurnState) => dropAvatarTurn(state, undefined);

/**
 * With the button down the tracker measures the drag, and a drag too quick after the press drops it.
 * Once it turns the avatar, the move goes no further, so the room does not drag. A move without the
 * button cancels the tracker. Returns whether the move was used up.
 */
export const moveAvatarTurn = (state: AvatarTurnState, x: number, y: number, buttonDown: boolean): boolean => {
    const tracker = state.tracker;

    if (!tracker) return false;

    if (!buttonDown) {
        cancelAvatarTurn(state);

        return false;
    }

    const direction = tracker.move({ x, y }, getTimer());

    if (tracker.cancelled) state.tracker = undefined;

    if (direction === undefined) return false;

    state.turned = true;
    turnOwnAvatar(direction * 45, direction * 45);

    return true;
};
