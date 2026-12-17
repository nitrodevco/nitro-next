// Body filled by hand from build 116's parser - the generator has no preserve step, so re-apply after a regeneration.
import { AvatarActionStateType, IMessageDataWrapper } from '@nitrodevco/nitro-api';

import { ClientCapability, hasClientCapability } from '../../../../ClientCapabilities';
import { IRoomAvatarUpdate } from './IRoomAvatarUpdate';

/**
 * One entry of Flash's `UserUpdateMessageParser`. Habbo's build 116 reads one more int after the
 * status string, which build 140 takes for the user's standing in the room's own group; the server
 * sends it only to a client that announced `avatar_collectibles`. Nothing in the client says which
 * feature that int belongs to: tying it to
 * `avatar_collectibles` is this port's and its server's assumption, so that one name selects the
 * whole build 116 layout of the room user packets.
 */
export const UserUpdateParser = (wrapper: IMessageDataWrapper): IRoomAvatarUpdate => {
    const item = {
        objectId: wrapper.readInt(),
        sourceX: wrapper.readInt(),
        sourceY: wrapper.readInt(),
        sourceZ: parseFloat(wrapper.readString()),
        headRotation: ((wrapper.readInt() % 8) * 45),
        bodyRotation: ((wrapper.readInt() % 8) * 45),
        jumpingPower: wrapper.readInt(),
        targetX: 0,
        targetY: 0,
        targetZ: 0,
        height: 0,
        didMove: false,
        canStandUp: false,
        skipPositionUpdate: false,
        roomGroupStatus: null,
        actions: [],
    } as IRoomAvatarUpdate;

    const status = wrapper.readString();

    if (hasClientCapability(ClientCapability.AvatarCollectibles)) item.roomGroupStatus = wrapper.readInt();

    const parts = status.split('/');

    for (const part of parts) {
        const pieces = part.split(' ');
        const piece = pieces[0];

        if (piece === 'wf') item.skipPositionUpdate = true;

        if (pieces[0] === '') continue;

        if (pieces.length >= 2) {
            switch (piece as AvatarActionStateType) {
                case AvatarActionStateType.Walk: {
                    const values = pieces[1].split(',');

                    if (values.length >= 3) {
                        item.targetX = parseInt(values[0]);
                        item.targetY = parseInt(values[1]);
                        item.targetZ = parseFloat(values[2]);
                        item.didMove = true;
                    }

                    break;
                }
                case AvatarActionStateType.Sit: {
                    if (pieces.length >= 3) item.canStandUp = (pieces[2] === '1');

                    item.height = parseFloat(pieces[1]);
                    break;
                }
                case AvatarActionStateType.Lay: {
                    item.height = Math.abs(parseFloat(pieces[1]));
                    break;
                }
            }

            item.actions.push({ key: pieces[0], value: pieces[1] });
        }
    }

    return item;
};
