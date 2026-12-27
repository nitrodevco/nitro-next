// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type WhisperComposerType = {
    recipientName: string;
    text: string;
    styleId: number;
};

/** The recipient's name and the text joined by a space, then the style id. */
export class WhisperComposer implements IOutgoingPacket<WhisperComposerType> {
    public constructor(private params: WhisperComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            `${this.params.recipientName} ${this.params.text}`,
            this.params.styleId,
        ];
    }
}
