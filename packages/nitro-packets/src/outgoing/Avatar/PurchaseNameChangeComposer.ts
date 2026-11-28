// Body filled by hand from build 116's composer - the generator has no preserve step, so re-apply after a regeneration.
import { IOutgoingPacket } from '@nitrodevco/nitro-api';

/**
 * Build 116's `UnknownClass_45552f`: the paid name change window buying the name it checked
 * (`UnknownClass_865deb.unk_2f6e88`), answered by `PaidNameChangeResultMessage`. The header is the
 * port's own (7732), which only a server that has it answers.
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
