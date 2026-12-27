// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/** The keyboard layout from the other settings. The header is the port's own (7786). */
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
