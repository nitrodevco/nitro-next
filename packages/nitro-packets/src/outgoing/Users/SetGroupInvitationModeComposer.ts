// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownClass_404846`: sets who may invite the user to groups.
 * The header is the port's own (7765).
 */
export type SetGroupInvitationModeComposerType = {
    /** 0 to 2, the settings window's order. */
    mode: number;
};

export class SetGroupInvitationModeComposer implements IOutgoingPacket<SetGroupInvitationModeComposerType> {
    public constructor(private params: SetGroupInvitationModeComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.mode,
        ];
    }
}
