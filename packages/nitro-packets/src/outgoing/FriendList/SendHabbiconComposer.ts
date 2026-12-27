// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type SendHabbiconComposerType = {
    chatId: number;
    habbiconId: number;
    confirmationId: number;
};

/** A habbicon sent in a conversation from the messenger's picker. */
export class SendHabbiconComposer implements IOutgoingPacket<SendHabbiconComposerType> {
    public constructor(private params: SendHabbiconComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.chatId,
            this.params.habbiconId,
            this.params.confirmationId,
        ];
    }
}
