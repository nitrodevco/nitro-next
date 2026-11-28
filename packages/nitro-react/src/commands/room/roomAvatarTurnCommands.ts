/**
 * Build 116's drag to turn (`RoomDesktop.unk_5d91aa` and `_ownRoomEngine3`): a press held on the own
 * avatar and dragged sideways turns it where it stands, and letting go on the room sends the turn
 * (`TurnToComposer`). The local turn is only a preview: the server's next update of the avatar is
 * what it ends as.
 *
 * The state is the room canvas's (`AvatarTurnState`), made with each room: the tracker while the
 * press is held (`_toolTipWindow2`), and whether the last press turned the avatar (`obf_R1R`), which
 * keeps the click that follows the release from walking the avatar or opening its menu.
 */
import { AvatarActionStateType, RoomObjectCategoryEnum, RoomObjectVariableEnum, Vector3d } from '@nitrodevco/nitro-api';
import { TurnToComposer } from '@nitrodevco/nitro-packets';

import { Send } from '#base/context/communication';
import { getRoom, roomStore } from '#base/context/room';
import { avatarTurnTargetTile, AvatarTurnTracker, getTimer } from '#base/utils';

export interface AvatarTurnState {
    /** `_toolTipWindow2`: the press on the own avatar being dragged, while it is held. */
    tracker: AvatarTurnTracker | undefined;
    /** `obf_R1R`: the last press turned the avatar - its clicks reach the room no more. */
    turned: boolean;
}

/** `updateObjectUserDir` on the own avatar: body and head to these directions, in degrees. */
const turnOwnAvatar = (bodyDegrees: number, headDegrees: number) => getRoom()?.updateRoomObjectUserDirection(roomStore.getState().ownRoomIndex, new Vector3d(bodyDegrees), headDegrees);

/**
 * `unk_5d91aa` for `WME_DOWN`, at the canvas point `x`, `y`: the flag cleared and any tracker
 * dropped. A tracker starts when the user is not spectating, holds none of Ctrl, Alt and Shift,
 * is placing or moving nothing (`getSelectedObjectData`), and the first avatar the point hits
 * (no tolerance) is their own, standing, or sitting where they may stand up (`sit <h> 1`: on the
 * floor, not on a seat). It keeps the press, its time and the avatar's body and head directions -
 * the head's, when it has none, being the body's. Build 116 also starts none in a game session,
 * which this client has none of (the SnowWar arena is not ported).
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
    // `getNumber(FIGURE_CAN_STAND_UP) === 1`: the model holds the user update's flag (`UserUpdateParser`'s third `sit` token).
    const canStandUp = Number(avatar.model.getValue<boolean>(RoomObjectVariableEnum.FigureCanStandUp)) === 1;

    if ((posture !== AvatarActionStateType.Stand) && ((posture !== AvatarActionStateType.Sit) || !canStandUp)) return;

    const bodyDegrees = avatar.getDirection().x;
    // Unset (`undefined`) before the avatar's first update.
    const headDegrees = avatar.model.getValue<number>(RoomObjectVariableEnum.HeadDirection);

    state.tracker = new AvatarTurnTracker({ x, y }, getTimer(), bodyDegrees, Number.isFinite(headDegrees) ? headDegrees : bodyDegrees);
};

/**
 * `_ownRoomEngine3`, and the end of `unk_5d91aa`: the tracker dropped. A release on the room with
 * the avatar turned sends the turn, towards the tile next to the own avatar in that direction; any
 * other end - or the avatar's place unknown - sends nothing and puts a turned avatar back to the
 * directions it had at the press.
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

/** `unk_5d91aa` for `WME_UP` while a tracker is held: the release on the room, which sends a turn the drag made. */
export const releaseAvatarTurn = (send: Send, state: AvatarTurnState) => dropAvatarTurn(state, send);

/**
 * `unk_5d91aa` for any other event while a tracker is held - a release off the room
 * (`WME_UP_OUTSIDE`), the pointer leaving it (`WME_OUT`), a click without a release before it: the
 * tracker dropped, nothing sent, a turned avatar put back.
 */
export const cancelAvatarTurn = (state: AvatarTurnState) => dropAvatarTurn(state, undefined);

/**
 * `unk_5d91aa` for `WME_MOVE` while a tracker is held: with the button down, the tracker measures the
 * drag (`UnknownClass_e10df4.move`), and a drag too quick after the press drops it; once it turns the
 * avatar, the flag is set, the own avatar turned, body and head, and the move goes no further - the
 * room does not drag. A move without the button cancels the tracker as any other event does.
 * Whether the move was used up.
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
