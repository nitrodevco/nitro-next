// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * The paid name change window buying the name it checked, answered by `PaidNameChangeResultMessage`.
 * The header is the port's own (7732), which only a server that has it answers.
 */
export type PurchaseNameChangeComposerType = {
    name: string;
};

export class PurchaseNameChangeComposer implements IOutgoingPacket<PurchaseNameChangeComposerType> {
    public constructor(private params: PurchaseNameChangeComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.name,
        ];
    }
}
