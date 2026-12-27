// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type RemoveBotFromFlatComposerType = {
    /** The bot's own id, not its room object's. */
    botId: number;
};

export class RemoveBotFromFlatComposer implements IOutgoingPacket<RemoveBotFromFlatComposerType> {
    public constructor(private params: RemoveBotFromFlatComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.botId,
        ];
    }
}
