// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type CheckUserNameComposerType = {
    name: string;
    /** Sent, and echoed by the answer, only when the paid name change asks. */
    paidNameChange?: boolean;
};

export class CheckUserNameComposer implements IOutgoingPacket<CheckUserNameComposerType> {
    public constructor(private params: CheckUserNameComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.name,
            ...(this.params.paidNameChange ? [ true ] : []),
        ];
    }
}
