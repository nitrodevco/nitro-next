// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type OpenTradingComposerType = {
    objectId: number;
};

export class OpenTradingComposer implements IOutgoingPacket<OpenTradingComposerType> {
    public constructor(private params: OpenTradingComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.objectId,
        ];
    }
}
