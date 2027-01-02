import { IOutgoingPacket } from '@nitrodevco/nitro-api';

export type ResetUnseenItemsComposerType = {
    /** The unseen item category, 8 for habbicons. */
    category: number;
};

/** Every item of the category has been seen. */
export class ResetUnseenItemsComposer implements IOutgoingPacket<ResetUnseenItemsComposerType> {
    public constructor(private params: ResetUnseenItemsComposerType) { }

    public compose(): (number | string | boolean)[] {
        return [
            this.params.category,
        ];
    }
}
