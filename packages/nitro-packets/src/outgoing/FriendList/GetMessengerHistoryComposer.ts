// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type GetMessengerHistoryComposerType = {
    chatId: number;
    message: string;
};

export class GetMessengerHistoryComposer implements IOutgoingPacket<GetMessengerHistoryComposerType> {
    public constructor(private params: GetMessengerHistoryComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.chatId,
            this.params.message,
        ];
    }
}
