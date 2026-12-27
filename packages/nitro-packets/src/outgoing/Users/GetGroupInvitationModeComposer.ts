// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** Asks who may invite the user to groups. The header is the port's own (7764). */
export type GetGroupInvitationModeComposerType = object;

export class GetGroupInvitationModeComposer implements IOutgoingPacket<GetGroupInvitationModeComposerType> {
    public compose(): (number | string | boolean)[] {
        return [];
    }
}
