// Body filled by hand: the packet sync must not replace it.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ApproveNameComposerType = {
    /** The name to check - a pet's name from the catalogue's pet pages. */
    name: string;
    /** What is being named; 1 for a pet. */
    type: number;
};

/** Answered by `ApproveNameMessage`. */
export class ApproveNameComposer implements IOutgoingPacket<ApproveNameComposerType> {
    public constructor(private params: ApproveNameComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.name,
            this.params.type,
        ];
    }
}
