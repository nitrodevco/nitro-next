// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * What the user did in a wired window, answered by `WiredUiInputResultMessage` with the same request
 * id. The header is the port's own (7775).
 */
export type WiredUiInputComposerType = {
    furniId: number;
    requestId: number;
    /** `primary`, `secondary`, `close`, a key or a choice. */
    input: string;
    value: string;
};

export class WiredUiInputComposer implements IOutgoingPacket<WiredUiInputComposerType> {
    public constructor(private params: WiredUiInputComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.furniId,
            this.params.requestId,
            this.params.input,
            this.params.value,
        ];
    }
}
