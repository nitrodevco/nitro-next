// Body filled by hand from build 140's classes - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 140's `UnknownClass_57f557`: the other settings' keyboard layout.
 * The header is the port's own (7786).
 */
export type SetKeyboardLayoutComposerType = {
    /** 0 qwerty, 1 azerty, 2 qwertz. */
    layout: number;
};

export class SetKeyboardLayoutComposer implements IOutgoingPacket<SetKeyboardLayoutComposerType> {
    public constructor(private params: SetKeyboardLayoutComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.layout,
        ];
    }
}
