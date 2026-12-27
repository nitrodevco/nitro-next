// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ChatComposerType = {
    text: string;
    styleId: number;
    /** Flash counts it up per message for its lag tracking. */
    trackingId?: number;
};

export class ChatComposer implements IOutgoingPacket<ChatComposerType> {
    public constructor(private params: ChatComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.text,
            this.params.styleId,
            this.params.trackingId ?? -1,
        ];
    }
}
